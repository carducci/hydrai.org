import { describe, expect, it } from 'vitest'

import { API, harness, PREFIXES } from './query-support'
import {
  NEXT_QUERY,
  pageWithEmptyNext,
  pageWithForeignNext,
  pageWithIriNext,
  pageWithQueryNext,
} from './fixtures/result-pages'

/**
 * A next page is shown as what it is (read-json-ld-result-sets, design D2), for `sparql`.
 *
 * The server describes the next page; the client copies it. An IRI is read with `follow`; a query is
 * sent with `sparql` exactly as given, and only over the session's endpoint. The client never sends it
 * itself. A downstream-only file, so a sync leaves it.
 */

const ENDPOINT = `${API}/sparql`
const QUERY = `${PREFIXES}\nSELECT ?item WHERE { ?item a lend:Stack }`

async function answer(document: unknown) {
  const { runner, requests, findings } = await harness({
    sparqlEndpoint: ENDPOINT,
    routes: { [`POST ${ENDPOINT}`]: () => ({ document }) },
  })
  const outcome = await runner.run(QUERY)
  return { outcome, requests, findings }
}

/** The text between the first fence after `marker` and its closing fence. */
function fencedAfter(content: string, marker: string): string | null {
  const start = content.indexOf(marker)
  if (start < 0) return null
  const match = /(`{3,})sparql\n([\s\S]*?)\n\1/.exec(content.slice(start))
  return match ? (match[2] ?? null) : null
}

describe('a next page offered as a query', () => {
  it('ends the result with the query, character for character, after one request', async () => {
    const { outcome, requests } = await answer(pageWithQueryNext(API, ENDPOINT))

    expect(outcome.ok).toBe(true)
    expect(outcome.content).toContain('More rows follow. For the next page, send this query to sparql exactly as it is:')
    expect(fencedAfter(outcome.content, 'More rows follow.')).toBe(NEXT_QUERY)
    expect(outcome.content.trimEnd().endsWith('```')).toBe(true)
    // The client did not send the next query: the one request is the model's own.
    expect(requests).toHaveLength(1)
  })

  it('lists the page before saying more rows follow', async () => {
    const { outcome } = await answer(pageWithQueryNext(API, ENDPOINT))
    expect(outcome.content.indexOf(`${API}/items/50`)).toBeGreaterThan(-1)
    expect(outcome.content.indexOf('More rows follow.')).toBeGreaterThan(outcome.content.indexOf(`${API}/items/50`))
  })

  it('is not offered for another endpoint, and names that endpoint', async () => {
    const { outcome } = await answer(pageWithForeignNext(API))

    expect(outcome.content).toContain('More rows follow at <https://elsewhere.example/sparql>')
    expect(outcome.content).toContain(`sparql sends queries only to <${ENDPOINT}>`)
    expect(outcome.content).not.toContain('exactly as it is')
    expect(outcome.content).not.toContain(NEXT_QUERY)
  })

  it('is not offered when it names no endpoint', async () => {
    const document = pageWithQueryNext(API, ENDPOINT)
    const next = document['hydra:next'] as Record<string, unknown>
    delete next['hydrai:overEndpoint']
    const { outcome } = await answer(document)

    expect(outcome.content).toContain('More rows follow, but the server describes no way to them that this client reads.')
    expect(outcome.content).not.toContain(NEXT_QUERY)
  })
})

describe('a next page given another way', () => {
  it('offers an IRI to read with follow', async () => {
    const result = `${API}/NamedQuery/abc/Result`
    const { outcome, requests } = await answer(pageWithIriNext(result, API))

    expect(outcome.content).toContain(`More rows follow. Next page: <${result}/Page/2> — read it with follow.`)
    expect(requests).toHaveLength(1)
  })

  it('says an empty node gives no way on', async () => {
    const { outcome } = await answer(pageWithEmptyNext(API))
    expect(outcome.content).toContain('More rows follow, but the server describes no way to them that this client reads.')
  })

  it('rebases an IRI on another origin onto the session, and says so', async () => {
    const { outcome, findings } = await answer(pageWithIriNext('http://localhost:5000/api/NamedQuery/abc/Result', API))
    expect(outcome.content).toContain(`Next page: <${API}/NamedQuery/abc/Result/Page/2>`)
    expect(findings.quads().length).toBeGreaterThan(0)
  })

  it('says nothing of a next page when the answer has none', async () => {
    const document = pageWithQueryNext(API, ENDPOINT)
    delete document['hydra:next']
    const { outcome } = await answer(document)
    expect(outcome.content).not.toContain('More rows follow')
  })
})

import { describe, expect, it } from 'vitest'

import { API, harness, PREFIXES } from './query-support'
import libraryVocab from './fixtures/library-vocab.json'
import {
  NEXT_QUERY,
  pageWithEmptyNext,
  pageWithForeignNext,
  pageWithIriNext,
  pageWithQueryNext,
  sixtyRows,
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

/** The lending API, with a toolbox whose POST takes a `hydrai:NamedQuery`: an API that stores queries. */
const STORING_VOCAB = {
  ...libraryVocab,
  supportedClass: [
    ...libraryVocab.supportedClass,
    {
      '@id': 'lend:Toolbox',
      '@type': 'Class',
      supportedOperation: [
        { '@type': 'Operation', method: 'POST', expects: 'https://hydrai.org/ns/agent#NamedQuery' },
      ],
    },
  ],
}

async function answer(document: unknown, vocab?: unknown) {
  const { runner, requests, findings } = await harness({
    sparqlEndpoint: ENDPOINT,
    routes: { [`POST ${ENDPOINT}`]: () => ({ document }) },
    ...(vocab === undefined ? {} : { vocab }),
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

describe('rows the client does not list are never said to be held', () => {
  it('says rows 1 to 50 of 60 are listed, and names the ways on', async () => {
    const { outcome } = await answer(sixtyRows(API))

    expect(outcome.content).toContain('Rows 1–50 of 60.')
    expect(outcome.content).toContain(`${API}/items/50`)
    expect(outcome.content).not.toContain(`${API}/items/51`)
    expect(outcome.content).toContain(
      'Rows 51–60 are not listed. For a figure over all of them, ask for an aggregate. For the rows ' +
        'themselves, send the query again with an ORDER BY, a LIMIT of at most 50 and an OFFSET.',
    )
    expect(outcome.content).not.toContain('More rows follow')
  })

  it('adds that publishing the query gives its pages, where the API stores queries', async () => {
    const storing = await answer(sixtyRows(API), STORING_VOCAB)
    expect(storing.outcome.content).toContain(
      'This API also stores queries: publish this one, and its result comes in pages to follow.',
    )
    const plain = await answer(sixtyRows(API))
    expect(plain.outcome.content).not.toContain('stores queries')
  })

  it('puts the cut before the next page, which would skip the rows not listed', async () => {
    const { outcome } = await answer(pageWithQueryNext(API, ENDPOINT, 60))
    const cut = outcome.content.indexOf('Rows 51–60 are not listed.')
    expect(cut).toBeGreaterThan(-1)
    expect(outcome.content.indexOf('More rows follow.')).toBeGreaterThan(cut)
  })

  it('never says that rows are held here', async () => {
    const documents = [
      sixtyRows(API),
      pageWithQueryNext(API, ENDPOINT, 60),
      pageWithIriNext(`${API}/NamedQuery/abc/Result`, API),
      pageWithForeignNext(API),
      pageWithEmptyNext(API),
    ]
    for (const document of documents) {
      for (const vocab of [undefined, STORING_VOCAB]) {
        const { outcome } = await answer(document, vocab)
        expect(outcome.ok).toBe(true)
        expect(outcome.content).not.toMatch(/held here/i)
      }
    }
  })
})

import { describe, expect, it } from 'vitest'

import { createHttpClient } from '../src/http/client'
import { createContextStore } from '../src/rdf/document-loader'
import { isRemoteFailure, runRemotely } from '../src/query/remote'

import { API, harness, LEND, PREFIXES } from './query-support'

/**
 * A query's answer is read as JSON-LD where the endpoint serves it (read-json-ld-result-sets, D1).
 *
 * The `sparql` tool asks for `application/ld+json` first and the standard results format second, and
 * the response's content type decides the reader. The rows shown are the same from either, and the
 * answer never lands in the session's store. A downstream-only file, so a sync leaves it.
 */

const ENDPOINT = `${API}/sparql`
const RS = 'http://www.w3.org/2001/sw/DataAccess/tests/result-set#'
const CONTEXT = { rs: RS, xsd: 'http://www.w3.org/2001/XMLSchema#' }

/** `lend:Stack` is a class no collection serves, so the query goes to the endpoint with no count first. */
const QUERY = `${PREFIXES}\nSELECT ?stack ?fee WHERE { ?stack a lend:Stack }`

const binding = (variable: string, value: unknown) => ({ 'rs:variable': variable, 'rs:value': value })

/** Three solutions given out of index order, the second's fee unbound; the result set a blank node. */
const SELECT_LD = {
  '@context': CONTEXT,
  '@type': 'rs:ResultSet',
  'rs:resultVariable': ['stack', 'fee'],
  'rs:solution': [
    {
      'rs:index': 3,
      'rs:binding': [
        binding('stack', { '@id': `${API}/stacks/3` }),
        binding('fee', { '@value': '300.00', '@type': 'xsd:decimal' }),
      ],
    },
    {
      'rs:index': 1,
      'rs:binding': [
        binding('stack', { '@id': `${API}/stacks/1` }),
        binding('fee', { '@value': '100.00', '@type': 'xsd:decimal' }),
      ],
    },
    { 'rs:index': 2, 'rs:binding': [binding('stack', { '@id': `${API}/stacks/2` })] },
  ],
}

/** The same answer in the standard format. */
const SELECT_JSON = {
  head: { vars: ['stack', 'fee'] },
  results: {
    bindings: [
      {
        stack: { type: 'uri', value: `${API}/stacks/1` },
        fee: { type: 'literal', value: '100.00', datatype: 'http://www.w3.org/2001/XMLSchema#decimal' },
      },
      { stack: { type: 'uri', value: `${API}/stacks/2` } },
      {
        stack: { type: 'uri', value: `${API}/stacks/3` },
        fee: { type: 'literal', value: '300.00', datatype: 'http://www.w3.org/2001/XMLSchema#decimal' },
      },
    ],
  },
}

async function run(reply: { document?: unknown; text?: string }) {
  const harnessed = await harness({ sparqlEndpoint: ENDPOINT, routes: { [`POST ${ENDPOINT}`]: () => reply } })
  const before = harnessed.graph.size
  const outcome = await harnessed.runner.run(QUERY)
  return { ...harnessed, outcome, before }
}

/** An endpoint answering with any body and type, recording the `Accept` it was sent. */
function endpointServing(body: string, type: string | null) {
  const accepts: string[] = []
  const fetchImpl = (async (_input: string | URL | Request, init?: RequestInit) => {
    accepts.push(String((init?.headers as Record<string, string> | undefined)?.['Accept'] ?? ''))
    return new Response(body, { status: 200, headers: type === null ? {} : { 'Content-Type': type } })
  }) as unknown as typeof fetch
  const contexts = createContextStore({
    fetchJson: async (url) => {
      throw new Error(`the network must not be reached, but ${url} was requested`)
    },
  })
  return { http: createHttpClient({ fetchImpl }), loader: contexts.load, accepts }
}

describe('the sparql tool reads a JSON-LD answer', () => {
  it('asks for JSON-LD first and the standard format second', async () => {
    const { http, loader, accepts } = endpointServing(JSON.stringify(SELECT_JSON), 'application/sparql-results+json')
    await runRemotely('SELECT * WHERE { ?s ?p ?o }', ENDPOINT, http, loader)
    expect(accepts).toEqual(['application/ld+json, application/sparql-results+json;q=0.9'])
  })

  it('shows its variables as columns and its three rows in rs:index order', async () => {
    const { outcome } = await run({ document: SELECT_LD })

    expect(outcome.ok).toBe(true)
    expect(outcome.ranOn).toBe('remote')
    const lines = outcome.content.split('\n')
    const header = lines.indexOf('stack | fee')
    expect(header).toBeGreaterThan(-1)
    expect(lines.slice(header + 2, header + 5)).toEqual([
      `${API}/stacks/1 | 100.00`,
      `${API}/stacks/2 | `,
      `${API}/stacks/3 | 300.00`,
    ])
  })

  it('shows the same rows as the standard format gives for the same answer', async () => {
    const fromLd = await run({ document: SELECT_LD })
    const fromJson = await run({ text: JSON.stringify(SELECT_JSON) })
    expect(fromJson.outcome.ok).toBe(true)
    expect(fromLd.outcome.content).toBe(fromJson.outcome.content)
  })

  it("reads an ASK's rs:boolean as the standard format's answer", async () => {
    const ask = `${PREFIXES}\nASK { ?stack a lend:Stack }`
    const answer = async (reply: { document?: unknown; text?: string }) => {
      const { runner } = await harness({ sparqlEndpoint: ENDPOINT, routes: { [`POST ${ENDPOINT}`]: () => reply } })
      return runner.run(ask)
    }
    const fromLd = await answer({ document: { '@context': CONTEXT, '@type': 'rs:ResultSet', 'rs:boolean': true } })
    const fromJson = await answer({ text: JSON.stringify({ head: {}, boolean: true }) })
    expect(fromLd.ok).toBe(true)
    expect(fromLd.content).toBe(fromJson.content)
    expect(fromLd.content).toContain('true')
  })

  it('keeps an empty answer an empty result', async () => {
    const { outcome } = await run({
      document: { '@context': CONTEXT, '@type': 'rs:ResultSet', 'rs:resultVariable': ['stack'] },
    })
    expect(outcome.ok).toBe(true)
    expect(outcome.content).toMatch(/matched nothing/)
  })

  it("leaves the session's store as it was", async () => {
    const { outcome, graph, before } = await run({ document: SELECT_LD })
    expect(outcome.ok).toBe(true)
    expect(graph.size).toBe(before)
    expect(graph.match(null, `${RS}solution`, null)).toEqual([])
    expect(graph.subjects().some((subject) => subject.startsWith(`${API}/stacks/`))).toBe(false)
  })

  it('still reads the standard format, as before', async () => {
    const { outcome } = await run({ text: JSON.stringify(SELECT_JSON) })
    expect(outcome.ok).toBe(true)
    expect(outcome.content).toContain(`${API}/stacks/2 | `)
  })

  it.each([['application/json'], ['text/plain'], [null]])(
    'still reads the standard format labelled %s, as before',
    async (type) => {
      const { http, loader } = endpointServing(JSON.stringify(SELECT_JSON), type)
      const result = await runRemotely('SELECT * WHERE { ?s ?p ?o }', ENDPOINT, http, loader)
      expect(isRemoteFailure(result) ? result.reason : null).toBeNull()
      expect(isRemoteFailure(result) ? [] : result.rows).toHaveLength(SELECT_JSON.results.bindings.length)
    },
  )

  it.each([['application/json; charset=utf-8'], ['text/plain'], [null]])(
    'reads JSON-LD labelled %s as JSON-LD, not as zero rows',
    async (type) => {
      const { http, loader } = endpointServing(JSON.stringify(SELECT_LD), type)
      const result = await runRemotely('SELECT * WHERE { ?s ?p ?o }', ENDPOINT, http, loader)
      expect(isRemoteFailure(result) ? result.reason : null).toBeNull()
      expect(isRemoteFailure(result) ? [] : result.rows).toHaveLength(SELECT_LD['rs:solution'].length)
    },
  )
})

describe('an answer the client cannot read', () => {
  it('names text/html', async () => {
    const { http, loader } = endpointServing('<html><body>Hello</body></html>', 'text/html; charset=utf-8')
    const result = await runRemotely('SELECT * WHERE { ?s ?p ?o }', ENDPOINT, http, loader)
    expect(isRemoteFailure(result)).toBe(true)
    if (!isRemoteFailure(result)) return
    expect(result.reason).toContain('could not read')
    expect(result.reason).toContain('text/html')
  })

  it('gives the Content-Type as it was served', async () => {
    const { http, loader } = endpointServing('<html></html>', 'text/html')
    const result = await runRemotely('ASK {}', ENDPOINT, http, loader)
    expect(isRemoteFailure(result) && result.reason).toMatch(/Content-Type was text\/html\./)
  })

  it('names the type of a JSON-LD document that holds no result set', async () => {
    const plain = JSON.stringify({ '@context': { lend: LEND }, '@id': `${API}/stacks/1`, 'lend:heading': 'x' })
    const { http, loader } = endpointServing(plain, 'application/ld+json')
    const result = await runRemotely('SELECT * WHERE { ?s ?p ?o }', ENDPOINT, http, loader)
    expect(isRemoteFailure(result) && result.reason).toMatch(/holds no rs:ResultSet/)
    expect(isRemoteFailure(result) && result.reason).toContain('application/ld+json')
  })

  it.each([['{}'], ['{"error":"busy"}'], ['{"results":{"bindings":[]}}'], ['null'], ['[]'], ['42']])(
    'refuses JSON that is neither format, %s, rather than showing zero rows',
    async (body) => {
      const { http, loader } = endpointServing(body, 'application/json')
      const result = await runRemotely('SELECT * WHERE { ?s ?p ?o }', ENDPOINT, http, loader)
      expect(isRemoteFailure(result) && result.reason).toMatch(/could not read/)
      expect(isRemoteFailure(result) && result.reason).toContain('Content-Type was application/json.')
    },
  )
})

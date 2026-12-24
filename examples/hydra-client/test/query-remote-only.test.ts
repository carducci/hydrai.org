import { beforeEach, describe, expect, it } from 'vitest'

import { engineLoaded, resetEngine } from '../src/query/local'

import { API, PREFIXES, harness, pagedStacks } from './query-support'

/**
 * A runner that may not run a query itself (query-remote-only).
 *
 * A server that holds many users' sessions in one process, mago-mcp among them, must not materialise
 * a member's collection to answer a query, and builds without the local engine at all. So with
 * `localQueries: false` both of the runner's ways onto the local path, no answering endpoint and an
 * endpoint out of step, become refusals.
 *
 * As in `query.test.ts`, the assertions are about what did not happen: which requests were issued,
 * and whether the engine was ever reached for. Nothing here executes a query locally, so the file
 * pays none of Comunica's start-up; the default's local path is pinned in `query-local.test.ts`.
 */

beforeEach(() => {
  resetEngine()
})

const bindings = (variable: string, value: string | number) =>
  JSON.stringify({
    head: { vars: [variable] },
    results: { bindings: [{ [variable]: { type: 'literal', value: String(value) } }] },
  })

/** Answers every query, the client's COUNT and the model's alike, with one row: `?n = held`. */
function endpointHolding(held: number) {
  return () => ({ text: bindings('n', held) })
}

const sparqlBodies = (requests: readonly { url: string; body: string | null }[]) =>
  requests
    .filter((request) => request.url === `${API}/sparql`)
    .map((request) => decodeURIComponent((request.body ?? '').replace(/^query=/, '')))

const COUNT_TOMES = `${PREFIXES}\nSELECT (COUNT(*) AS ?n) WHERE { ?t a lend:Tome }`

describe('a runner with localQueries: false', () => {
  it('refuses when no endpoint was advertised, and requests nothing', async () => {
    // The collection is there to be read: a refusal that requested nothing has to have chosen not to.
    const { runner, requests } = await harness({ localQueries: false, routes: pagedStacks(300, 25) })

    const outcome = await runner.run(COUNT_TOMES)

    expect(outcome.ok).toBe(false)
    expect(outcome.ranOn).toBeNull()
    expect(outcome.requested).toBe(false)
    expect(outcome.content).toMatch(/runs queries only on the API's own SPARQL endpoint/)
    expect(outcome.content).toMatch(/advertises none/)
    expect(requests).toHaveLength(0)
    expect(engineLoaded()).toBe(false)
  })

  it('names the advertised endpoint when it did not answer the probe', async () => {
    const { runner, requests } = await harness({
      localQueries: false,
      advertisedEndpoint: `${API}/sparql`,
      routes: pagedStacks(300, 25),
    })

    const outcome = await runner.run(COUNT_TOMES)

    expect(outcome.ok).toBe(false)
    expect(outcome.content).toContain(`<${API}/sparql>`)
    expect(outcome.content).toMatch(/did not answer/)
    expect(requests).toHaveLength(0)
    expect(engineLoaded()).toBe(false)
  })

  it('refuses an endpoint out of step with both counts, having read only a first page and a count', async () => {
    const { runner, requests } = await harness({
      localQueries: false,
      sparqlEndpoint: `${API}/sparql`,
      routes: { ...pagedStacks(3467, 25), [`POST ${API}/sparql`]: endpointHolding(10) },
    })

    const outcome = await runner.run(COUNT_TOMES)

    expect(outcome.ok).toBe(false)
    expect(outcome.ranOn).toBeNull()
    expect(outcome.requested).toBe(true)
    expect(outcome.content).toMatch(/runs queries only on the API's own SPARQL endpoint/)
    expect(outcome.content).toMatch(/the API declares 3467, the endpoint holds 10 — 3457 missing/)
    expect(outcome.content).not.toMatch(/Computed locally/)

    // One page of the collection, to read its declared total, and the endpoint's count. The other
    // 138 pages are never requested, and the model's query never reaches the stale endpoint.
    expect(requests.filter((request) => request.method === 'GET').map((request) => request.url)).toEqual([
      `${API}/stacks`,
    ])
    const sent = sparqlBodies(requests)
    expect(sent).toHaveLength(1)
    expect(sent[0]).toMatch(/COUNT\(DISTINCT/)
    expect(engineLoaded()).toBe(false)
  })

  it('runs the query on the endpoint when the counts agree', async () => {
    const { runner, requests } = await harness({
      localQueries: false,
      sparqlEndpoint: `${API}/sparql`,
      routes: { ...pagedStacks(300, 25), [`POST ${API}/sparql`]: endpointHolding(300) },
    })

    const outcome = await runner.run(COUNT_TOMES)

    expect(outcome.ok).toBe(true)
    expect(outcome.ranOn).toBe('remote')
    expect(outcome.content).toMatch(/300/)
    expect(sparqlBodies(requests).some((query) => /COUNT\(\*\)/.test(query))).toBe(true)
    expect(engineLoaded()).toBe(false)
  })
})

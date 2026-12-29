import { describe, expect, it } from 'vitest'

import { createHttpClient } from '../src/http/client'
import { createContextStore } from '../src/rdf/document-loader'
import { isRemoteFailure, runRemotely } from '../src/query/remote'

/**
 * Review of carducci/hydrai.org#19 (read-json-ld-result-sets), round 1.
 *
 * Before the change, `runRemotely` read any 200 whose body parsed as SPARQL results JSON, whatever its
 * Content-Type. The change reads the body only when the type is exactly
 * `application/sparql-results+json`, so an endpoint that labels the same body `application/json`, or
 * sends no type at all, now fails every query and every sync count. Discovery's probe still accepts
 * that endpoint as reachable, because it checks only `response.ok`. Design D1 says a 200 that is
 * neither format "is the failure it is today", and the sparql-query spec says a standard endpoint's
 * rows show "as before this change". Before this change, these answers were not failures.
 */

const ENDPOINT = 'https://lending.example/api/sparql'
const RESULTS = JSON.stringify({
  head: { vars: ['s'] },
  results: { bindings: [{ s: { type: 'uri', value: 'https://lending.example/api/stacks/1' } }] },
})

function endpointLabelling(type: string | null) {
  const fetchImpl = (async () =>
    new Response(RESULTS, {
      status: 200,
      headers: type === null ? {} : { 'Content-Type': type },
    })) as unknown as typeof fetch
  return {
    http: createHttpClient({ fetchImpl }),
    loader: createContextStore({ allowNetwork: false }).load,
  }
}

/**
 * Review of carducci/hydrai.org#19, round 2.
 *
 * The change asks for `application/ld+json` first, so an endpoint that honours that `Accept` now sends
 * JSON-LD. A server that writes it with a generic JSON writer labels it `application/json` (Express's
 * `res.json()` always does). Any type but `application/ld+json` is read as SPARQL results JSON, and a
 * body with no `head`, `results` or `boolean` reads as zero rows, so the sparql tool reports a confident
 * "matched nothing" for an answer that held rows. Before the change the client asked for the standard
 * format only, and the same endpoint answered with it.
 */
describe('review #19: an answer that held rows is never shown as an empty result', () => {
  const RESULT_SET = JSON.stringify({
    '@context': { rs: 'http://www.w3.org/2001/sw/DataAccess/tests/result-set#' },
    '@type': 'rs:ResultSet',
    'rs:resultVariable': ['s'],
    'rs:solution': [
      { 'rs:index': 1, 'rs:binding': [{ 'rs:variable': 's', 'rs:value': { '@id': 'https://lending.example/api/stacks/1' } }] },
    ],
  })

  it('does not read a JSON-LD answer labelled application/json as zero rows', async () => {
    // An endpoint that serves JSON-LD to a client asking for it, with a generic JSON writer's type.
    const fetchImpl = (async (_input: string | URL | Request, init?: RequestInit) => {
      const accept = String((init?.headers as Record<string, string> | undefined)?.['Accept'] ?? '')
      return accept.includes('application/ld+json')
        ? new Response(RESULT_SET, { status: 200, headers: { 'Content-Type': 'application/json; charset=utf-8' } })
        : new Response(RESULTS, { status: 200, headers: { 'Content-Type': 'application/sparql-results+json' } })
    }) as unknown as typeof fetch
    const http = createHttpClient({ fetchImpl })
    const loader = createContextStore({ allowNetwork: false }).load

    const result = await runRemotely('SELECT ?s WHERE { ?s ?p ?o }', ENDPOINT, http, loader)
    // Read as its rows, or refused as unreadable: either is honest. Zero rows is not.
    if (!isRemoteFailure(result)) {
      expect(result.rows).toEqual([{ s: 'https://lending.example/api/stacks/1' }])
    }
  })
})

describe('review #19: a standard answer is still read whatever JSON type labels it', () => {
  it('reads SPARQL results JSON served as application/json, as it did before the change', async () => {
    const { http, loader } = endpointLabelling('application/json')
    const result = await runRemotely('SELECT ?s WHERE { ?s ?p ?o }', ENDPOINT, http, loader)
    expect(isRemoteFailure(result) ? result.reason : null).toBeNull()
    expect(isRemoteFailure(result) ? [] : result.rows).toEqual([{ s: 'https://lending.example/api/stacks/1' }])
  })
})

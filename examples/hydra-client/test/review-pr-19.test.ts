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

describe('review #19: a standard answer is still read whatever JSON type labels it', () => {
  it('reads SPARQL results JSON served as application/json, as it did before the change', async () => {
    const { http, loader } = endpointLabelling('application/json')
    const result = await runRemotely('SELECT ?s WHERE { ?s ?p ?o }', ENDPOINT, http, loader)
    expect(isRemoteFailure(result) ? result.reason : null).toBeNull()
    expect(isRemoteFailure(result) ? [] : result.rows).toEqual([{ s: 'https://lending.example/api/stacks/1' }])
  })
})

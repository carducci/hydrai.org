import { DataFactory } from 'n3'
import { describe, expect, it } from 'vitest'

import { verifyEchoGraph } from '../src/execute/payload'
import { HYDRAI, RDFS } from '../src/rdf/terms'

const { literal, namedNode, quad } = DataFactory

/**
 * A query in a write's echo is compared by what it means (query-results-and-echo, design D3).
 *
 * Mago stores a named query's `hydrai:queryText` as its SPARQL checker reprints it, so a character
 * comparison read a 201 as a failed write. A downstream-only file, so a sync leaves it.
 */

const SUBJECT = 'http://localhost:1648/Api/NamedQuery/abc'
const SENT = 'PREFIX ns: <https://mago.co/ns#> select ?e where { ?e a ns:Event }'

/** The echo check on one predicate: what was written, against what came back. */
function check(predicate: string, sent: string, returned: string | null) {
  const written = [quad(namedNode(SUBJECT), namedNode(predicate), literal(sent))]
  const echoed = returned === null ? [] : [quad(namedNode(SUBJECT), namedNode(predicate), literal(returned))]
  return verifyEchoGraph(written, echoed, SUBJECT, new Map([[predicate, sent]]))
}

describe('a query in a write echo is compared by meaning', () => {
  it('passes the reprint the spec names', () => {
    const echo =
      'SELECT ?e WHERE { ?e <http://www.w3.org/1999/02/22-rdf-syntax-ns#type> <https://mago.co/ns#Event> . }'
    expect(check(HYDRAI.queryText, SENT, echo)).toEqual([])
  })

  it.each([
    ['whitespace', 'PREFIX ns: <https://mago.co/ns#>\n\nselect ?e\n  where {\n    ?e a ns:Event\n  }\n'],
    ['keyword case', 'prefix ns: <https://mago.co/ns#> SELECT ?e WHERE { ?e a ns:Event }'],
    ['prefixed names written as full IRIs', 'select ?e where { ?e a <https://mago.co/ns#Event> }'],
    ['a written as rdf:type', 'PREFIX ns: <https://mago.co/ns#> select ?e where { ?e <http://www.w3.org/1999/02/22-rdf-syntax-ns#type> ns:Event }'],
    ['a final .', 'PREFIX ns: <https://mago.co/ns#> select ?e where { ?e a ns:Event . }'],
    ['another prefix label', 'PREFIX m: <https://mago.co/ns#> select ?e where { ?e a m:Event }'],
  ])('passes a reprint that changes %s', (_, echo) => {
    expect(check(HYDRAI.queryText, SENT, echo)).toEqual([])
  })

  it('fails a different class, naming hydrai:queryText', () => {
    const echo = 'PREFIX ns: <https://mago.co/ns#> select ?e where { ?e a ns:Contact }'
    expect(check(HYDRAI.queryText, SENT, echo)).toEqual([
      { predicate: HYDRAI.queryText, requested: SENT, returned: echo },
    ])
  })

  it('fails a changed literal', () => {
    const sent = 'PREFIX ns: <https://mago.co/ns#> select ?e where { ?e ns:status "active" }'
    const echo = 'PREFIX ns: <https://mago.co/ns#> select ?e where { ?e ns:status "Active" }'
    expect(check(HYDRAI.queryText, sent, echo)).toHaveLength(1)
  })

  it('fails a query the echo dropped', () => {
    expect(check(HYDRAI.queryText, SENT, null)).toEqual([
      { predicate: HYDRAI.queryText, requested: SENT, returned: null },
    ])
  })

  it('compares an unparseable pair exactly', () => {
    expect(check(HYDRAI.queryText, 'not a query', 'not a query')).toEqual([])
    expect(check(HYDRAI.queryText, 'not a query', 'not  a query')).toHaveLength(1)
    // One side parsing is not enough to call them the same.
    expect(check(HYDRAI.queryText, 'not a query', SENT)).toHaveLength(1)
    expect(check(HYDRAI.queryText, SENT, 'not a query')).toHaveLength(1)
  })

  it('still fails another field whose echo differs only in whitespace', () => {
    expect(check(RDFS.label, 'Active leads', 'Active  leads')).toEqual([
      { predicate: RDFS.label, requested: 'Active leads', returned: 'Active  leads' },
    ])
  })

  it('still fails a query text reprinted under another predicate', () => {
    const echo = 'select ?e where { ?e a <https://mago.co/ns#Event> }'
    expect(check(RDFS.comment, SENT, echo)).toHaveLength(1)
  })
})

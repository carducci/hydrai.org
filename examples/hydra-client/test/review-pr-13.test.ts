import { DataFactory } from 'n3'
import { describe, expect, it } from 'vitest'

import { createExecutor } from '../src/execute/dispatch'
import { verifyEchoGraph } from '../src/execute/payload'
import { createHttpClient } from '../src/http/client'
import { createContextStore } from '../src/rdf/document-loader'
import { createFindings } from '../src/rdf/findings'
import { quadsFromJsonLd } from '../src/rdf/ingest'
import { createSessionGraph } from '../src/rdf/session-graph'
import { GRAPHS, HYDRAI } from '../src/rdf/terms'
import { projectTools } from '../src/project/tools'
import { createTrace } from '../src/trace'
import { buildCapabilityModel, constraintsFor, constraintsOfShape } from '../src/vocab/capability'

import magoContext from './fixtures/mago-context.json'
import magoEntrypoint from './fixtures/mago-entrypoint.json'
import magoShapes from './fixtures/mago-shapes.json'
import magoVocab from './fixtures/mago-vocab.json'

/**
 * Review of PR 13 (query-results-and-echo) at b2e34ec: defects reproduced, one test each.
 *
 * The harness is the PR's own (`query-results.test.ts`), copied so this file stands alone.
 */
const ENTRY = 'http://localhost:1648/Api/'
const RESULT = `${ENTRY}NamedQuery/abc/Result`
const ASK = `${ENTRY}NamedQuery/def/Result`
const EVENT = `${ENTRY}Event/`

const CONTEXT = {
  rs: 'http://www.w3.org/2001/sw/DataAccess/tests/result-set#',
  hydra: 'http://www.w3.org/ns/hydra/core#',
  rdfs: 'http://www.w3.org/2000/01/rdf-schema#',
  xsd: 'http://www.w3.org/2001/XMLSchema#',
}

const binding = (variable: string, value: unknown) => ({
  '@type': 'rs:ResultBinding',
  'rs:variable': variable,
  'rs:value': value,
})

/** Two variables, three solutions given out of index order, the second row's fee unbound. */
const SELECT = {
  '@context': CONTEXT,
  '@id': RESULT,
  '@type': 'rs:ResultSet',
  'rs:resultVariable': ['lead', 'fee'],
  'rs:solution': [
    {
      '@type': 'rs:ResultSolution',
      'rs:index': 3,
      'rs:binding': [binding('lead', { '@id': `${EVENT}30` }), binding('fee', { '@value': '300.00', '@type': 'xsd:decimal' })],
    },
    {
      '@type': 'rs:ResultSolution',
      'rs:index': 1,
      'rs:binding': [binding('lead', { '@id': `${EVENT}10` }), binding('fee', { '@value': '100.00', '@type': 'xsd:decimal' })],
    },
    {
      '@type': 'rs:ResultSolution',
      'rs:index': 2,
      'rs:binding': [binding('lead', { '@id': `${EVENT}20` })],
    },
  ],
  'hydra:operation': [{ '@type': 'hydra:Operation', 'hydra:method': 'GET' }],
  'rdfs:seeAlso': { '@id': `${ENTRY}NamedQuery/abc` },
}

const ASK_RESULT = {
  '@context': CONTEXT,
  '@id': ASK,
  '@type': 'rs:ResultSet',
  'rs:boolean': true,
}

interface Served {
  readonly body: string
  readonly type: string
}

async function executorServing(
  routes: Readonly<Record<string, Served>>,
  options: { freshForMs?: number; graph?: ReturnType<typeof createSessionGraph> } = {},
) {
  const fetchImpl = (async (input: string | URL | Request) => {
    const url = String(input)
    const served = routes[url]
    if (!served) return new Response(`no route for ${url}`, { status: 404 })
    return new Response(served.body, { status: 200, headers: { 'Content-Type': served.type } })
  }) as unknown as typeof fetch

  const contexts = createContextStore({
    // The served context is a fixture; anything else reaching the network is a test failure.
    fetchJson: async (url) => {
      if (url === `${ENTRY}Context`) return magoContext
      throw new Error(`the network must not be reached, but ${url} was requested`)
    },
  })
  const graph = options.graph ?? createSessionGraph()
  const findings = createFindings()

  graph.ingestDocument(await quadsFromJsonLd(magoVocab, contexts.load, `${ENTRY}Vocab`), GRAPHS.vocab)
  graph.ingestDocument(await quadsFromJsonLd(magoShapes, contexts.load, `${ENTRY}Shapes`), GRAPHS.shapes)
  graph.ingestDocument(await quadsFromJsonLd(magoEntrypoint, contexts.load, ENTRY), GRAPHS.context)

  const model = buildCapabilityModel(graph)
  const surface = projectTools(model, {
    constraintsFor: (iri) => constraintsFor(graph, iri),
    constraintsOfShape: (iri) => constraintsOfShape(graph, iri),
    findings,
  })
  return createExecutor({
    http: createHttpClient({ fetchImpl }),
    graph,
    contexts,
    findings,
    trace: createTrace(),
    surface,
    model,
    origin: ENTRY,
    entrypoint: ENTRY,
    ...(options.freshForMs === undefined ? {} : { freshForMs: options.freshForMs }),
  })
}

const jsonLd = (document: unknown): Served => ({ body: JSON.stringify(document), type: 'application/ld+json' })

const EVENT_DOC = {
  '@context': CONTEXT,
  '@id': `${EVENT}10`,
  '@type': 'http://schema.org/Event',
  'rdfs:label': 'Spring gala',
}

describe('review: a result set read again', () => {
  it('keeps the declared column order when the second read is served from the store', async () => {
    const executor = await executorServing({ [RESULT]: jsonLd(SELECT) }, { freshForMs: 60_000 })
    const first = await executor.execute('get_resource', { iri: RESULT })
    expect(first.content).toContain('lead | fee')
    // Within the freshness window the read is a store hit, rendered with no document in hand.
    const second = await executor.execute('get_resource', { iri: RESULT })
    expect(second.content).toContain('held locally')
    expect(second.content).toContain('lead | fee')
  })
})

describe('review: a 2xx body that is malformed JSON-LD', () => {
  it('is not reported as a successful read, and does not erase what was held', async () => {
    const graph = createSessionGraph()
    const routes: Record<string, Served> = { [`${EVENT}10`]: jsonLd(EVENT_DOC) }
    const executor = await executorServing(routes, { graph })
    expect((await executor.execute('get_resource', { iri: `${EVENT}10` })).content).toContain('label: Spring gala')

    // The same resource answers again, its JSON-LD cut off mid-body.
    const whole = JSON.stringify(EVENT_DOC)
    routes[`${EVENT}10`] = { body: whole.slice(0, whole.length - 5), type: 'application/ld+json' }
    await new Promise((resolve) => setTimeout(resolve, 5))
    const broken = await executor.execute('get_resource', { iri: `${EVENT}10` })
    expect(broken.requested).toBe(true)
    expect(broken.ok).toBe(false)
    expect(graph.match(`${EVENT}10`, 'http://www.w3.org/2000/01/rdf-schema#label', null, GRAPHS.data)).toHaveLength(1)
  })
})

describe('review: a reprinted query holding a blank node', () => {
  const { literal, namedNode, quad } = DataFactory
  const SUBJECT = `${ENTRY}NamedQuery/abc`
  const check = (sent: string, returned: string) =>
    verifyEchoGraph(
      [quad(namedNode(SUBJECT), namedNode(HYDRAI.queryText), literal(sent))],
      [quad(namedNode(SUBJECT), namedNode(HYDRAI.queryText), literal(returned))],
      SUBJECT,
      new Map([[HYDRAI.queryText, sent]]),
    )

  // sparqljs numbers `[]` and `( … )` from a counter that runs on across parses, so the two sides
  // get different blank-node labels and their parse trees never compare equal.
  it.each([
    [
      'whitespace and a final .',
      'PREFIX ns: <https://mago.co/ns#> select ?e where { ?e ns:fee [ ns:amount ?a ] }',
      'PREFIX ns: <https://mago.co/ns#>\nSELECT ?e WHERE {\n  ?e ns:fee [ ns:amount ?a ] .\n}',
    ],
    [
      'prefixed names written out, around a collection',
      'PREFIX ns: <https://mago.co/ns#> select ?e where { ?e ns:tags (1 2) }',
      'SELECT ?e WHERE { ?e <https://mago.co/ns#tags> ( 1 2 ) . }',
    ],
  ])('passes a reprint that changes only %s', (_, sent, echo) => {
    expect(check(sent, echo)).toEqual([])
  })
})

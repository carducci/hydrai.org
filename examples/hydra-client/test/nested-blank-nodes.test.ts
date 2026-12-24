import { describe, expect, it } from 'vitest'

import { createExecutor } from '../src/execute/dispatch'
import { createHttpClient } from '../src/http/client'
import { createContextStore } from '../src/rdf/document-loader'
import { createFindings } from '../src/rdf/findings'
import { quadsFromJsonLd } from '../src/rdf/ingest'
import { createSessionGraph } from '../src/rdf/session-graph'
import { GRAPHS } from '../src/rdf/terms'
import { projectTools } from '../src/project/tools'
import { createTrace } from '../src/trace'
import { buildCapabilityModel, constraintsFor, constraintsOfShape } from '../src/vocab/capability'

import magoContext from './fixtures/mago-context.json'
import magoEntrypoint from './fixtures/mago-entrypoint.json'
import magoShapes from './fixtures/mago-shapes.json'
import magoVocab from './fixtures/mago-vocab.json'

/**
 * A rendered resource shows its nested values (render-nested-blank-nodes).
 *
 * Mago's entry point carries its example queries and its search template as blank nodes. Rendered
 * from the subject's own quads alone, each came out "(empty)" (mago#1867); `describe` now carries the
 * blank nodes, so `renderTerm` finds their properties. A downstream-only file, so a sync leaves it.
 */

const ENTRY = 'http://localhost:1648/Api/'
const SPARQL = 'http://localhost:3030/mago/sparql'

async function getEntryPoint(): Promise<string> {
  const fetchImpl = (async (input: string | URL | Request) => {
    const url = String(input)
    if (url !== ENTRY) return new Response(`no route for ${url}`, { status: 404 })
    return new Response(JSON.stringify(magoEntrypoint), {
      status: 200,
      headers: { 'Content-Type': 'application/ld+json' },
    })
  }) as unknown as typeof fetch

  const contexts = createContextStore({
    // The served context is a fixture; anything else reaching the network is a test failure.
    fetchJson: async (url) => {
      if (url === `${ENTRY}Context`) return magoContext
      throw new Error(`the network must not be reached, but ${url} was requested`)
    },
  })
  const graph = createSessionGraph()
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
  const executor = createExecutor({
    http: createHttpClient({ fetchImpl }),
    graph,
    contexts,
    findings,
    trace: createTrace(),
    surface,
    model,
    origin: ENTRY,
    entrypoint: ENTRY,
  })

  const outcome = await executor.execute('get_resource', { iri: ENTRY })
  expect(outcome.ok).toBe(true)
  return outcome.content
}

describe('a rendered resource shows its nested values', () => {
  it("shows the Mago entry point's example queries and search template, not (empty)", async () => {
    const rendered = await getEntryPoint()

    for (const example of magoEntrypoint.exampleQuery) {
      expect(rendered).toContain(example.intent)
      expect(rendered).toContain(example.queryText)
    }
    // All three run over the one endpoint, so count it rather than find it once.
    const overEndpoint = rendered.split('\n').join(' ').split(`overEndpoint: ${SPARQL}`).length - 1
    expect(overEndpoint).toBe(3)

    expect(rendered).toContain('http://localhost:1648/Api/User/Id/{userId}')
    expect(rendered).toMatch(/variable: userId\b/)
    expect(rendered).not.toContain('(empty)')
  })
})

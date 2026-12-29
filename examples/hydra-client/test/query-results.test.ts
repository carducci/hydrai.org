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
import { pageWithForeignNext, pageWithIriNext } from './fixtures/result-pages'

/**
 * A query's result set reads as a table (query-results-and-echo, design D1 and D2).
 *
 * Mago serves a named query's result as JSON-LD in the W3C result-set vocabulary, the house syntax
 * for every resource. Rendered generically its solutions came out in no fixed order; `follow` and
 * `get_resource` now show it as the table it is. A downstream-only file, so a sync leaves it.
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

async function executorServing(routes: Readonly<Record<string, Served>>) {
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
  })
}

const jsonLd = (document: unknown): Served => ({ body: JSON.stringify(document), type: 'application/ld+json' })

describe('a result set renders as a table', () => {
  it('shows the columns, and the rows in rs:index order with an unbound cell empty', async () => {
    const executor = await executorServing({ [RESULT]: jsonLd(SELECT) })
    const outcome = await executor.execute('get_resource', { iri: RESULT })

    expect(outcome.ok).toBe(true)
    const lines = outcome.content.split('\n')
    const header = lines.indexOf('lead | fee')
    expect(header).toBeGreaterThan(-1)
    expect(lines.slice(header + 2, header + 5)).toEqual([
      `${EVENT}10 | 100.00`,
      `${EVENT}20 | `,
      `${EVENT}30 | 300.00`,
    ])
    expect(outcome.content).toContain('3 rows.')
    // The table is the rendering; the solutions are not repeated as blank-node data lines.
    expect(outcome.content).not.toContain('solution:')
    expect(outcome.content).not.toContain('resultVariable:')
  })

  it('renders the operation and the link after the table, as on any resource', async () => {
    const executor = await executorServing({ [RESULT]: jsonLd(SELECT) })
    const { content } = await executor.execute('get_resource', { iri: RESULT })

    const table = content.indexOf('lead | fee')
    const link = content.indexOf(`seeAlso: ${ENTRY}NamedQuery/abc`)
    const operation = content.indexOf(`- GET — re-read with \`get_resource\` ("${RESULT}")`)
    expect(table).toBeGreaterThan(-1)
    expect(link).toBeGreaterThan(table)
    expect(operation).toBeGreaterThan(link)
  })

  it('keeps the declared column order when the store already knew the variable names', async () => {
    // `fee` held before `lead`, from another result: the store would list it first; the document does not.
    const earlier = { '@context': CONTEXT, '@id': ASK, '@type': 'rs:ResultSet', 'rs:resultVariable': ['fee', 'lead'] }
    const executor = await executorServing({ [ASK]: jsonLd(earlier), [RESULT]: jsonLd(SELECT) })
    expect((await executor.execute('get_resource', { iri: ASK })).content).toContain('Columns: fee | lead.')
    const { content } = await executor.execute('get_resource', { iri: RESULT })
    expect(content).toContain('lead | fee')
  })

  it('cuts rows beyond the row budget, and says so', async () => {
    const many = {
      ...SELECT,
      'rs:solution': Array.from({ length: 60 }, (_, index) => ({
        'rs:index': index + 1,
        'rs:binding': [binding('lead', { '@id': `${EVENT}${index + 1}` })],
      })),
    }
    const executor = await executorServing({ [RESULT]: jsonLd(many) })
    const { content } = await executor.execute('get_resource', { iri: RESULT })
    expect(content).toContain('Rows 1–50 of 60.')
    expect(content).toContain(`${EVENT}50 | `)
    expect(content).not.toContain(`${EVENT}51 | `)
    expect(content).toContain('Rows 51–60 are not listed.')
  })

  it("shows an ASK's rs:boolean through follow", async () => {
    const executor = await executorServing({ [ASK]: jsonLd(ASK_RESULT) })
    const outcome = await executor.execute('follow', { iri: ASK })
    expect(outcome.ok).toBe(true)
    expect(outcome.content).toBe(
      `@id: ${ASK}\n@type: http://www.w3.org/2001/sw/DataAccess/tests/result-set#ResultSet\n\nAnswer: true`,
    )
  })

  it('renders a resource that is not a result set exactly as before', async () => {
    const event = {
      '@context': CONTEXT,
      '@id': `${EVENT}10`,
      '@type': 'http://schema.org/Event',
      'rdfs:label': 'Spring gala',
      'rdfs:seeAlso': { '@id': `${EVENT}11` },
    }
    const executor = await executorServing({ [`${EVENT}10`]: jsonLd(event) })
    const outcome = await executor.execute('get_resource', { iri: `${EVENT}10` })
    expect(outcome.content).toBe(
      `@id: ${EVENT}10\n@type: http://schema.org/Event\nlabel: Spring gala\nseeAlso: ${EVENT}11`,
    )
  })
})

describe("a result set's next page is offered to follow", () => {
  const PAGE = `${RESULT}/Page/1`
  const BASE = `${ENTRY}Item`

  it('lists 50 rows, then says more rows follow and gives the next page once', async () => {
    const executor = await executorServing({ [PAGE]: jsonLd(pageWithIriNext(RESULT, BASE)) })
    const { ok, content } = await executor.execute('follow', { iri: PAGE })

    expect(ok).toBe(true)
    expect(content).toContain(`${BASE}/items/50`)
    const more = content.indexOf(`More rows follow. Next page: <${RESULT}/Page/2> — read it with follow.`)
    expect(more).toBeGreaterThan(content.indexOf(`${BASE}/items/50`))
    expect(content.split(`${RESULT}/Page/2`)).toHaveLength(2)
    // The plain data line is gone: it did not say the next page was the rest of the rows.
    expect(content).not.toMatch(/^next: /m)
  })

  it('says the same through get_resource', async () => {
    const executor = await executorServing({ [PAGE]: jsonLd(pageWithIriNext(RESULT, BASE)) })
    const { content } = await executor.execute('get_resource', { iri: PAGE })
    expect(content).toContain(`More rows follow. Next page: <${RESULT}/Page/2> — read it with follow.`)
  })

  it('does not say more rows follow on the last page', async () => {
    const last = pageWithIriNext(RESULT, BASE)
    delete last['hydra:next']
    const executor = await executorServing({ [PAGE]: jsonLd(last) })
    const { content } = await executor.execute('follow', { iri: PAGE })
    expect(content).toContain(`${BASE}/items/50`)
    expect(content).not.toContain('More rows follow')
  })

  it('does not offer a next query where the session has no endpoint, and names the one it gave', async () => {
    const executor = await executorServing({ [PAGE]: jsonLd({ ...pageWithForeignNext(BASE), '@id': PAGE }) })
    const { content } = await executor.execute('follow', { iri: PAGE })
    expect(content).toContain('More rows follow at <https://elsewhere.example/sparql>')
    expect(content).not.toContain('exactly as it is')
  })
})

describe('a read that holds no RDF names its content type', () => {
  it('names text/csv for a 200 CSV body', async () => {
    const csv = { body: 'lead,fee\nhttp://localhost:1648/Api/Event/10,100.00\n', type: 'text/csv' }
    const executor = await executorServing({ [RESULT]: csv })
    const outcome = await executor.execute('get_resource', { iri: RESULT })
    expect(outcome.content).toBe(
      `<${RESULT}> answered 200 with text/csv, which holds no RDF this client reads, so nothing is held about it.`,
    )
    expect(outcome.content).not.toContain('Nothing is held')
  })

  it('names the type of a JSON body that yields no quads, through follow', async () => {
    const plain = { body: JSON.stringify({ lead: 'x' }), type: 'application/json' }
    const executor = await executorServing({ [RESULT]: plain })
    const outcome = await executor.execute('follow', { iri: RESULT })
    expect(outcome.content).toContain('answered 200 with application/json, which holds no RDF this client reads')
  })
})

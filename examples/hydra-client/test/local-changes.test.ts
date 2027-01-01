import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

/**
 * Local changes to pristine files, pinned.
 *
 * `npm run sync` mirrors every upstream file that is not an adaptation, so it would silently put back
 * upstream's text over a change made here first. hydrAI 0.2 changed four such files ahead of upstream
 * (MagoTech's HydraClient): the `sparql` control and the orchestration prompt tell the agent to look
 * for a tool before it writes a query, and two tests pin that and the run-time default. Until upstream
 * carries them, each line below must still be in its file; a sync that drops one fails here, naming
 * the file and the line. When upstream has them, `sync:check` shows no drift and this list can go.
 *
 * render-nested-blank-nodes changed a fifth: `describe` in `src/rdf/session-graph.ts` returns the
 * concise bounded description, the subject's quads with those of every blank node they reach, so a
 * rendered resource shows its nested values (Mago's example queries) instead of "(empty)". Its walk
 * is pinned the same way.
 *
 * query-results-and-echo changed four more: `follow` and `get_resource` show an `rs:ResultSet` as a
 * table (`src/execute/dispatch.ts`, its terms in `src/rdf/terms.ts`, its column order read by
 * `src/rdf/ingest.ts`), a read that holds no RDF names its content type, and the write check compares
 * `hydrai:queryText` by parsed query (`src/execute/payload.ts`).
 *
 * toolbox-tier added T4 to the ladder in `src/vocab/tiers.ts`, and the term it reads.
 * tier-individuals made the tiers hydrAI's own IRIs.
 *
 * read-json-ld-result-sets changed five more: `sparql` asks for JSON-LD first and reads by content type
 * (`src/query/remote.ts`, with the loader its callers in `src/query/engine.ts` and `src/query/sync.ts`
 * pass), a result set's next page is shown as what it is and the client's own cut no longer says the
 * rows are held (`src/query/results.ts`), and `follow` shows the next page in place of a `next:` line
 * (`src/execute/dispatch.ts`). The reader they share, `src/query/result-set.ts`, is downstream-only.
 *
 * query-remote-only lets a server keep SPARQL off its own process: with `localQueries: false` a query
 * runs on the API's endpoint or is refused (`src/query/engine.ts`, `src/query/sync.ts`), and the tier
 * map says so (`src/vocab/tiers.ts`), as do `mcp/server.ts` and `mcp/session.ts`. Losing these lines
 * would bring back materialising whole collections in a server that many users share.
 *
 * This file is an adaptation (`sync-upstream.mjs` never touches it).
 */
const PINNED: Record<string, string[]> = {
  'src/query/tool.ts': [
    'Before writing a query, look for a tool that already answers it: the API\'s toolbox (a hydrAI',
    'toolbox the entry point names), and the tools a collection links among its affordances. A stored',
    'query there runs on the server as it is; follow its result rather than writing it again. When the',
    'toolbox offers an operation to add a tool, publish a query you will run again.',
  ],
  'src/agent/prompt.ts': [
    'Before writing a sparql query, look for a tool that already answers it: the API\'s toolbox',
    '(named from the entry point) and the tools a collection links. A stored query there is run by',
    'following its result, the same way every time. When the toolbox offers an operation to add a',
    'tool, publish a query you will run again. To act, pass a',
  ],
  'test/execute.test.ts': [
    "describe('a parameter with a run-time default', () => {",
    "'hydrai:default': { '@id': 'lend:today', '@type': 'hydrai:RunTimeValue' },",
    "it('is left unset when the agent gives no value', async () => {",
    "expect(requests[0]?.url).not.toContain('since')",
    "it('carries the value the agent does give', async () => {",
  ],
  'test/prompt.test.ts': [
    "describe('the agent looks for a tool before it writes a query', () => {",
    "expect(description).toContain(\"Before writing a query, look for a tool that already answers it: the API's toolbox\")",
    "expect(ORCHESTRATION).toContain(\"Before writing a sparql query, look for a tool that already answers it: the API's toolbox\")",
  ],
  'src/rdf/session-graph.ts': [
    'const seenBlankNodes = new Set<string>()',
    "const pending = described.map((q) => q.object).filter((o) => o.termType === 'BlankNode')",
    'if (seenBlankNodes.has(next.value)) continue',
    'seenBlankNodes.add(next.value)',
    'const nested = store.getQuads(next, null, null, dataGraph)',
    'described.push(...nested)',
    "pending.push(...nested.map((q) => q.object).filter((o) => o.termType === 'BlankNode'))",
  ],
  'src/execute/dispatch.ts': [
    'if (graph.match(iri, RDF.type, RS.ResultSet, GRAPHS.data).length === 0) return null',
    'const table = renderResultSet(iri)',
    'const columnOrder = new Map<string, readonly string[]>()',
    'if (!(cause instanceof SyntaxError) || isJsonType(response.contentType)) throw cause',
    '`which holds no RDF this client reads, so nothing is held about it.`,',
    'const read = readResultSet(graph, iri, columnOrder.get(iri))',
    'const next = rebaseNext(read.next, collectionDeps)',
    'const RESULT_SET_TABLE = new Set<string>([RS.resultVariable, RS.solution, RS.boolean, HYDRA.next])',
  ],
  'src/rdf/terms.ts': [
    "rs: 'http://www.w3.org/2001/sw/DataAccess/tests/result-set#',",
    'export const RS = {',
    'toolbox: `${NS.hydrai}toolbox`,',
    'NamedQuery: `${NS.hydrai}NamedQuery`,',
  ],
  'src/query/remote.ts': [
    'export const RESULTS_ACCEPT = `${LD_JSON}, ${RESULTS_JSON};q=0.9`',
    'accept: RESULTS_ACCEPT,',
    'return await readJsonLd(response.body, response.url || endpoint, loader)',
  ],
  'src/query/results.ts': [
    'export function renderNext(next: NextPage | null | undefined, endpoint: string | null = null): string | null {',
    'cut ? `Rows 1–${shown.length} of ${total}.` : `${total} row${total === 1 ? \'\' : \'s\'}.`,',
    'export function storesQueries(model: CapabilityModel): boolean {',
    "return short.replaceAll('|', '\\\\|') // as a Markdown table escapes it: the bar separates cells",
  ],
  'src/query/engine.ts': [
    'const result = await runRemotely(query, deps.sparqlEndpoint, deps.http, deps.contexts.load)',
    'const next = rebaseNext(result.next ?? null, deps)',
    'endpoint: deps.sparqlEndpoint,',
    'readonly localQueries?: boolean',
    'const localQueries = deps.localQueries ?? true',
    'if (!localQueries && deps.sparqlEndpoint === null) {',
    'if (!localQueries) {',
    '...divergenceLines(diverged, deps.prefixes),',
  ],
  'src/query/sync.ts': [
    'const counted = await runRemotely(countQuery(entry.memberClassIri), deps.endpoint, deps.http, deps.contexts.load)',
    'export function divergenceLines(',
    '...divergenceLines(diverged, deps.prefixes),',
  ],
  'mcp/server.ts': [
    'readonly localQueries?: boolean',
    'const localQueries = options.localQueries ?? true',
    'const session = await composeSession(entrypoint, token, trace, { localQueries })',
  ],
  'mcp/session.ts': [
    'const localQueries = options.localQueries ?? true',
    'localQueries,',
    'const endpointDisposition = describeEndpoint(endpoint, discovered.sparqlEndpoint, localQueries)',
  ],
  'src/vocab/tiers.ts': [
    'export const TIERS = [HYDRAI.T0, HYDRAI.T1, HYDRAI.T2, HYDRAI.T3, HYDRAI.T4] as const',
    'const toolbox = readToolbox(graph, discovered.entrypoint)',
    'if (tier === HYDRAI.T3 && evidence.toolboxTakesPost) {',
    "[HYDRAI.T4]: 'Toolbox — agents add the tools they reuse',",
    'extras.localQueries === false',
  ],
  'src/rdf/ingest.ts': ['export async function valuesInDocumentOrder(', 'export function isJsonType(contentType: string | null): boolean {'],
  'src/execute/payload.ts': [
    "if (key === 'prefixes' || key === 'base') return undefined",
    "if (!labels.has(label)) labels.set(label, `b${labels.size}`)",
    'const same = quad.predicate.value === HYDRAI.queryText ? sameQuery : sameValue',
  ],
}

/** The lines of `file` that are not in it, each compared trimmed, so indentation alone is no change. */
function missingLines(text: string, pinned: string[]): string[] {
  const lines = new Set(text.replace(/\r\n/g, '\n').split('\n').map((line) => line.trim()))
  return pinned.filter((line) => !lines.has(line.trim()))
}

describe('local changes to pristine files survive a sync from upstream', () => {
  for (const [file, pinned] of Object.entries(PINNED)) {
    it(`${file} still has its local lines`, () => {
      const text = readFileSync(fileURLToPath(new URL(`../${file}`, import.meta.url)), 'utf8')
      const missing = missingLines(text, pinned)
      expect(
        missing,
        `${file} has lost local changes (did \`npm run sync\` overwrite it from upstream?). Missing:\n` +
          missing.map((line) => `  ${file}: ${line}`).join('\n'),
      ).toEqual([])
    })
  }

  it('names the file and the line when a sync drops one', () => {
    const upstream = 'A query tool.\nWrite a complete query, including its own PREFIX lines.\n'
    expect(missingLines(upstream, PINNED['src/query/tool.ts']!)).toEqual(PINNED['src/query/tool.ts'])
    const kept = PINNED['src/query/tool.ts']!.map((line) => `    ${line}`).join('\r\n')
    expect(missingLines(kept, PINNED['src/query/tool.ts']!)).toEqual([])
  })
})

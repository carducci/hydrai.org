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

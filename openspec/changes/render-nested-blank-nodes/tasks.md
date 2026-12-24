# Tasks

## 1. The description

- [x] 1.1 In `examples/hydra-client/test/session-graph.test.ts`, add the three scenarios of "A description carries its blank nodes" (nested, cycle, named resource not followed); they fail against today's `describe`; proof: `npm test` (A description carries its blank nodes)
- [ ] 1.2 In `src/rdf/session-graph.ts`, make `describe` return the concise bounded description as design D1 says, and update its doc comment on `SessionGraph`; the 1.1 tests pass; proof: `npm test` (A description carries its blank nodes)

## 2. The rendering

- [ ] 2.1 Add a test that renders the entry point of `test/fixtures/mago-entrypoint.json` through `get_resource` (the MCP server, as `test/mcp.test.ts` does, or the executor, as `test/execute.test.ts` does) and asserts the scenario "The Mago entry point's example queries"; proof: `npm test` (A rendered resource shows its nested values)

## 3. The pin

- [ ] 3.1 Add `src/rdf/session-graph.ts` and the walk's distinctive lines to `PINNED` in `test/local-changes.test.ts`, and name this change in its comment, as design D3 says; proof: `npm test` (The change survives a sync from upstream)

## 4. verify

- [ ] 4.1 Run `npm test` and `npm run build` at the repository root; both pass
- [ ] 4.2 Run `npm run typecheck` and `npm test` in `examples/hydra-client`; both pass
- [ ] 4.3 Run `npx openspec validate render-nested-blank-nodes --strict`; it passes

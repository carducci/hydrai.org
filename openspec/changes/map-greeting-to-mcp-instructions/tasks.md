# Tasks

## 1. The definition

- [x] 1.1 Add the sentence of design D1 to `greeting`'s comment in `vocab/agent.ttl`, with its test in
  `vocab/vocab.test.mjs`; proof: `npm test` (The vocabulary says how a greeting maps to MCP instructions)

## 2. The pages

- [x] 2.1 Correct the Orientation row in `site/docs/vocabulary.md`, with the test that no page says "died
  with"; proof: `npm test` (The vocabulary says how a greeting maps to MCP instructions)
- [x] 2.2 Add a section on MCP to `site/docs/greeting.md`, and one sentence to `site/docs/safety.md`, as design
  D2 and `STYLE.md`; proof: `npm test` (Only the API's publisher delivers its greeting as instructions)

## 3. verify

- [x] 3.1 For each row of design's table, introduce the fault, see the named test fail, and undo it; quote each
  failing test's name in the pull request
- [x] 3.2 Run `npm test` and `npm run build`; both pass
- [x] 3.3 Run `openspec validate map-greeting-to-mcp-instructions --strict`; it passes

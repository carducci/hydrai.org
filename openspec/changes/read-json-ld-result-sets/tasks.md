# Tasks

## 1. Reading JSON-LD

- [x] 1.1 Move the result-set reader out of `renderResultSet` (`src/execute/dispatch.ts`) so `src/query/remote.ts` can use it, with no change in what `follow` and `get_resource` show; proof: `npm test` in `examples/hydra-client` (A query's answer is read as JSON-LD where the endpoint serves it)
- [x] 1.2 In `src/query/remote.ts`, send the `Accept` of design D1 and read by content type into a graph of its own; tests for JSON-LD, an ASK, SPARQL results JSON, neither, and the store left alone; proof: `npm test` in `examples/hydra-client` (A query's answer is read as JSON-LD where the endpoint serves it)

## 2. The next page

- [x] 2.1 Carry `next` on `QueryRows` and show it as design D2, for `sparql`; the four fixtures and the character-for-character test; proof: `npm test` in `examples/hydra-client` (A next page offered as a query is shown whole)
- [x] 2.2 Show it for `follow` and `get_resource`, and leave out the plain `next:` line; proof: `npm test` in `examples/hydra-client` (A result set's next page is offered to follow)
- [ ] 2.3 Reword the client's own cut as design D3, with the publish sentence over the capability model; update the tests that pin the old wording; proof: `npm test` in `examples/hydra-client` (Rows the client does not list are never said to be held)

## 3. Vocabulary and docs

- [ ] 3.1 Change `overEndpoint`'s comment in `vocab/agent.ttl` and add "A next page" to `site/docs/named-query.md`, following `STYLE.md`; proof: `npm test` and `npm run build` at the root (overEndpoint names the endpoint of any query)
- [ ] 3.2 Say in `examples/hydra-client/README.md` what `sparql` asks for and how a next page is shown; proof: `npm test` at the root (A next page offered as a query is shown whole)

## 4. verify

- [ ] 4.1 Run `npm run typecheck` and `npm test` in `examples/hydra-client`; both pass
- [ ] 4.2 Run `npm test` and `npm run build` at the repository root; both pass
- [ ] 4.3 Run `npx openspec validate read-json-ld-result-sets --strict`; it passes

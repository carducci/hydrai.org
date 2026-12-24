# Tasks

## 1. Result sets

- [ ] 1.1 Add the result-set vocabulary's IRIs to `src/rdf/terms.ts` and, in `renderResource` (`src/execute/dispatch.ts`), render a subject typed `rs:ResultSet` as design D1 says, through `renderRows` (`src/query/results.ts`); test the SELECT fixture (rows in `rs:index` order, an unbound cell) and the ASK fixture, and that other resources render unchanged; proof: `npm test` in `examples/hydra-client` (A result set renders as a table)
- [ ] 1.2 When a 2xx body yields no quads, name its content type as design D2 says; test a `text/csv` body; proof: `npm test` in `examples/hydra-client` (A read that holds no RDF names its content type)

## 2. The write check

- [ ] 2.1 In `src/execute/payload.ts`, compare `hydrai:queryText` by parsed query as design D3 says, using `sparqljs` as `src/query/parse.ts` does; test each known reprinting, a changed query, a dropped query, an unparseable pair and an unchanged non-query predicate; proof: `npm test` in `examples/hydra-client` (A query in a write's echo is compared by meaning)

## 3. Documentation

- [ ] 3.1 Say in `examples/hydra-client/README.md` how `follow` and `get_resource` show a result set, and that a query's echo is compared by meaning; proof: `npm test` at the root (A result set renders as a table)

## 4. verify

- [ ] 4.1 Run `npm run typecheck` and `npm test` in `examples/hydra-client`; both pass
- [ ] 4.2 Run `npm test` and `npm run build` at the repository root; both pass
- [ ] 4.3 Run `npx openspec validate query-results-and-echo --strict`; it passes

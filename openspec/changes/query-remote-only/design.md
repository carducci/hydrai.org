# Design

## Context

Read at `3bd2d99` (`main`, 2026-12-24):

- `src/query/engine.ts`, `createQueryRunner(deps)`: parse → term check → if `sparqlEndpoint`
  (probed and answering) → scope → `checkEndpointSync` → refuse (unprovable) or **run the local
  path** (diverged) or run remotely; with no endpoint → **the local path**. The local path
  (`runLocalPath`) scopes, materialises every scoped collection into the session graph, runs the
  completeness check, then `runLocally`, which dynamically imports `@comunica/query-sparql-rdfjs`.
- `mcp/session.ts` composes a session (discover, model, surface, value sets, executor) and passes
  `createQueryRunner` its dependencies. The `Session` it returns exposes `handle`, `entrypoint`,
  `tokenPresent`, `executor`, `map` and `lastUsedAt`: no graph, model or HTTP client.
- `mcp/server.ts`, `HydraMcpServerOptions`: `store`, `trace`, `defaultToken`, `logSink`.
- mago-mcp pins this repository as its `hydrai-cloud` submodule and wraps it by injection, never by
  editing it (mago-mcp `openspec/config.yaml`). It aliases Comunica to a module that throws.

## Decisions

### D1. One option, threaded from the server to the runner

`HydraMcpServerOptions` gains `localQueries?: boolean` (default `true`). The server passes it to
the session composition, which passes it to `createQueryRunner` as `QueryEngineDeps.localQueries`.
Nothing else reads it.

*Alternative rejected:* composing the steps in mago-mcp (Pax's first lean, and Michael's choice).
It needs the session's graph and capability model, which a `Session` does not expose; exposing
them would be a larger change to this client's contract than one option.

*Alternative rejected:* an option on the session store. The store holds sessions; it does not
compose them.

### D2. With `localQueries: false`, both fallbacks become refusals

In `createQueryRunner.run`:

- No `sparqlEndpoint`: return a refusal, `requested: false`, before scoping anything. Its text says
  the server runs queries only on the API's SPARQL endpoint, and that none answered at connect
  (naming the advertised one when there was one).
- Sync check finds divergence: return a refusal carrying the same per-class lines as
  `checkEndpointSync`'s diverged refusal (the API's count, the endpoint's, how many are missing),
  `requested: true`, instead of `runLocalPath`.
- The unprovable case and the remote-failure case are refusals already; unchanged.

`runLocalPath` is never called, so `engineLoaded()` stays `false` and no collection is
materialised for a query.

*Alternative rejected:* refusing at the top of `run` whenever `localQueries` is false and the
endpoint diverges, without running the sync check. The sync check is the thing that finds the
divergence.

### D3. The map says what the session will do

In `mcp/session.ts`, with `localQueries: false`, the disposition line is "SPARQL runs on the
advertised endpoint <…>." when one answered, and otherwise "SPARQL is not available on this server:
it runs queries only on the API's own endpoint, and none answered." An agent reading the map is
not told that queries run locally.

## Checks that hold each requirement

- `test/query.test.ts` (or a new `test/query-remote-only.test.ts`), over the existing fixtures and
  `query-support.ts`: no endpoint → refusal, zero requests, `engineLoaded()` false; diverged counts
  → refusal with both counts, requests limited to the sync check's first pages and counts, no
  collection page beyond the first, `engineLoaded()` false; in-step counts → runs remotely.
- A test that the default (`localQueries` absent) still takes the local path in both cases, so the
  browser client is unchanged.
- A session test: the map's disposition line with `localQueries: false`, with and without an
  answering endpoint.

## Open

None.

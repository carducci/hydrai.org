# Tasks

## 1. The option

- [x] 1.1 Add `localQueries?: boolean` to `HydraMcpServerOptions` (`mcp/server.ts`) and thread it through the session composition in `mcp/session.ts` to `createQueryRunner` as `QueryEngineDeps.localQueries`, default `true`, as design D1 says; proof: `npm run typecheck` (A server can forbid local query execution)

## 2. Refusals instead of the local path

- [x] 2.1 In `src/query/engine.ts`, with `localQueries: false`, refuse when there is no `sparqlEndpoint` before scoping, and refuse a diverged sync verdict with its per-class counts instead of calling `runLocalPath`, as design D2 says; test no endpoint (zero requests, `engineLoaded()` false), divergence (both counts, only first pages and counts requested, `engineLoaded()` false) and in step (runs remotely) over the fixtures; proof: `npm test` (A server can forbid local query execution)
- [x] 2.2 Test that a runner without `localQueries` still runs locally with no endpoint and on divergence; proof: `npm test` (A server can forbid local query execution)

## 3. The map

- [ ] 3.1 In `mcp/session.ts`, write the disposition line of design D3 when `localQueries` is false; test both lines; proof: `npm test` (The session map states where queries run)
- [ ] 3.2 Document `localQueries` where `examples/hydra-client/README.md` describes the MCP server's options; proof: `npm test` (A server can forbid local query execution)

## 4. verify

- [ ] 4.1 Run `npm test` and `npm run build` at the repository root; both pass
- [ ] 4.2 Run `npm run typecheck` and `npm test` in `examples/hydra-client`; both pass
- [ ] 4.3 Run `npx openspec validate query-remote-only --strict`; it passes

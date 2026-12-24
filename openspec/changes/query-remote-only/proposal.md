# A deployment can keep SPARQL off its own process

## Why

`mago#1868`, under epic `mago#1749` (a SPARQL endpoint for Mago). Michael's QA of Mago's SPARQL
endpoint through the Mago MCP connector found no `sparql` tool: mago-mcp withholds it, because on
2026-12-14 Michael ruled out SPARQL in a shared process that holds members' graphs in its memory
(mago-mcp `openspec/epics/mago-mcp/explore.md`). Mago now serves `/Api/Sparql` itself, scoped to
the caller's token, so mago-mcp can offer the tool, provided the query only ever runs there.

The reference client cannot promise that today (`examples/hydra-client/src/query/engine.ts`). It
falls back to its local path in two cases:

- no endpoint answered `connect`'s probe; and
- the sync check finds that the endpoint is out of step with the API (the counts differ).

The local path reads every page of the scoped collections into the session graph, then loads
Comunica. In mago-mcp, which builds without Comunica, that means a whole collection in the shared
server's memory and many requests to Mago, and then a failure anyway. A server that wraps this
client cannot prevent it: a `Session` exposes no graph, model or HTTP client
(`mcp/session.ts`). So the switch belongs here.

Michael, 2026-12-24, on the choice between composing the steps in mago-mcp and an option here
(this change is the fallback he accepted for when the wrapper cannot reach what composing needs):
"Now that I better understand the context, I go with both of your leans. Please proceed to make it
so".

## What Changes

- `createHydraMcpServer` takes an option, `localQueries`, default `true`. With `false`, every
  session it composes runs `sparql` only on a probed endpoint:
  - no endpoint answered the probe: the query is refused, nothing is requested, and the result
    says that this server runs queries only on the API's SPARQL endpoint;
  - the sync check finds the endpoint out of step: the query is refused with the counts from the
    API and from the endpoint, never answered locally;
  - Comunica is never loaded, and no collection is materialised for a query.
- The session map's SPARQL line states that disposition instead of "queries run locally over
  materialised collections".
- With the default, behaviour is unchanged: the browser client and every existing test keep the
  local path.

## Non-goals

- No change to the term check, the sync check's counts, the remote request or the result format.
- No change to the vocabulary or the site.
- No removal of the local path: other deployments, the browser client among them, keep it.

## Resource map

Not needed: `examples/hydra-client` has no design class; the seam is mago-mcp's (`legacy`), in
`sparql-tool`.

## Impact

- Artifacts: `examples/hydra-client/src/`, `examples/hydra-client/mcp/`,
  `examples/hydra-client/test/`, `examples/hydra-client/README.md`.
- Systems: none until mago-mcp moves its `hydrai-cloud` submodule to a commit that holds this.
- People: none.

## Variances

None.

## Out of scope

- mago-mcp's `sparql` tool: change `sparql-tool` in carducci/mago-mcp, which builds on this one.
- The browser client offering the same switch in its settings.

## Before it starts

Nothing.

## QA and release

No QA lane (as `hydrai-tool-vocabulary`): the proof is `npm test` and `npm run build`. When the
story's pull request is reviewed clean, Michael merges it into `main`, and mago-mcp's
`sparql-tool` can then start.

## Builds on

None.

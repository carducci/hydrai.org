# A resource shows its nested blank nodes

## Why

`mago#1874`, under feature `mago#1869` (SPARQL through the Mago MCP connector) and epic `mago#1749`
(a SPARQL endpoint for Mago). Michael's QA of MagoTech PR 696 through the Mago MCP connector found
the entry point's three `exampleQuery` values rendered as "(empty)" (`mago#1867`). So was its
`hydra:search` IriTemplate. Mago's JSON-LD is correct: each is a blank node with its own
properties.

The fault is in this client. `renderResource` (`examples/hydra-client/src/execute/dispatch.ts`)
asks `graph.describe(iri)` for what to render, and `describe` returns only the quads whose subject is
that IRI (`src/rdf/session-graph.ts`). `renderTerm` already follows a blank node two levels down,
but it looks for the node's properties in that list, finds none, and prints "(empty)". mago-mcp
wraps this client and cannot fix it there (its `AGENTS.md`: "Wrap HydraClient, never fork it"; a
`Session` exposes no graph). The draft mago-mcp PR 137 holds the reproduction as `it.fails`.

Michael, 2026-12-24, chose a change of its own ("go for it") and, of the two places to fix it,
`describe` returning the blank-node closure ("I agree with A").

## What Changes

- `SessionGraph.describe(iri)` returns the subject's concise bounded description: its own quads,
  and, recursively, the quads of every blank node reached from them, each blank node once. A cycle
  of blank nodes ends. A named node (an IRI) is never followed.
- So a rendered resource shows its nested values: `get_resource` on Mago's entry point shows each
  example query's intent, query text and endpoint, and the search template and its mapping.
- The changed lines are pinned in `test/local-changes.test.ts`, so a sync from upstream cannot drop
  them silently.

## Non-goals

- No change to `renderTerm` or its depth cap, nor to the affordance footer.
- No following of IRIs: a description never pulls in another resource's data.
- No change to the vocabulary or the site.

## Resource map

Not needed: a fix in `examples/hydra-client`, which has no design class.

## Impact

- Artifacts: `examples/hydra-client/src/rdf/`, `examples/hydra-client/test/`.
- Systems: none until mago-mcp moves its `hydrai-cloud` submodule to a commit that holds this
  (`mago#1867`).
- People: none.

## Variances

None.

## Out of scope

- The same fix in MagoTech's upstream HydraClient (`src/Web/HydraClient`). Until it is there, the pin
  in `test/local-changes.test.ts` keeps it here.
- mago-mcp's pin bump and making its test a plain `it`: `mago#1867`.
- `replaceSubject` leaving a replaced description's old blank nodes in the store: nothing reaches
  them, so nothing renders them.

## Before it starts

Nothing.

## QA and release

No QA lane (as `query-remote-only`): the proof is `npm test` and `npm run build`. Pax walks Michael
through the built pull request, then he merges it into `main`, and `mago#1867` bumps mago-mcp's pin.

## Builds on

None.

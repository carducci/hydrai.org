# Design

## Context

Read at `f30e22e` (`main`, 2026-12-24), in `examples/hydra-client`:

- `src/rdf/session-graph.ts`, `describe(iri)`: `store.getQuads(namedNode(iri), null, null, dataGraph)`.
  It takes an IRI string, so a blank node cannot be described by a second call.
- `src/execute/dispatch.ts`, `renderResource(iri)` (its only non-test caller) renders the subject's
  own quads, and `renderTerm(quads, quad, depth)` expands a blank-node object, while `depth < 2`,
  from the quads it was given. With the subject's quads only, it finds no children: "(empty)".
- `test/fixtures/mago-entrypoint.json` is Mago's entry point, with three nested
  `hydrai:ExampleQuery` objects and a `hydra:search` IriTemplate with one mapping.
- `examples/hydra-client` is a vendored copy of MagoTech's `src/Web/HydraClient` (`UPSTREAM.md`).
  `npm run sync` puts upstream's text back over a pristine file; a local change is pinned in
  `test/local-changes.test.ts`.

## Decisions

### D1. `describe` returns the concise bounded description

`describe(iri)` gathers the subject's quads, then walks a work list of blank-node objects: for each
blank node not yet seen, it adds the node's quads (from the data graph) and queues their blank-node
objects. A `Set` of seen blank-node values ends cycles; a quad is added only from a node's first
expansion, so none repeats. Named-node objects are never queued. This is the "concise bounded
description" of the W3C member submission of that name, without its reification clause.

*Alternative rejected (Michael, 2026-12-24, "I agree with A"):* a separate graph method for a blank
node's quads, called from `renderTerm`. It changes the `SessionGraph` interface and the renderer,
and leaves the renderer's depth cap as the only guard against a cycle.

### D2. The renderer is unchanged

`renderTerm` already expands blank nodes from the quads it is given, and its depth cap bounds what
reaches the model. `renderResource` already renders only quads whose subject is the IRI as lines, so
the added blank-node quads appear only nested under the property that reaches them.

### D3. Pin the change against a sync

Add `src/rdf/session-graph.ts` to `PINNED` in `test/local-changes.test.ts` with the distinctive lines
of the walk (for example the seen-set and the queueing of blank-node objects), and extend the file's
comment to name this change, as it names hydrAI 0.2's.

## Sensors

| Requirement | Sensor |
| --- | --- |
| A description carries its blank nodes | `test/session-graph.test.ts`: nested, cycle and named-node scenarios |
| A rendered resource shows its nested values | an MCP or dispatch test over `test/fixtures/mago-entrypoint.json` |
| The change survives a sync from upstream | `test/local-changes.test.ts` |

## Open

None.

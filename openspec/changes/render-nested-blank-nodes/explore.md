# Explore: render-nested-blank-nodes

## Intent

Written by Pax; Michael confirms it by merging the spec PR.

- **What Michael is after:** an assistant on the Mago MCP connector sees what Mago's entry point
  actually advertises, starting with its example queries and its search template, so his re-QA of
  MagoTech PR 696 (`mago#1756`) can go through. Today each renders "(empty)" (`mago#1867`).
- **What he chose:** a change of its own in hydrai.org rather than amending `query-remote-only`
  (on the monitoring thread, "go for it"), and the fix in `describe`, which returns the blank-node
  closure, rather than in the renderer ("I agree with A").
- **What he'd hate to see:** the fix forked into mago-mcp (its rule: wrap HydraClient, never fork
  it); a description that follows IRIs and drags other resources into the model's context; a sync
  from upstream quietly undoing the fix.
- **Standards that decided it:** mago-mcp `AGENTS.md` ("Wrap HydraClient, never fork it"); this
  repository's `examples/hydra-client/UPSTREAM.md` (pin a local change to a pristine file).

The session opened on Pax's brief from the monitoring thread (`mago#1874`), not a message of
Michael's; the conversation follows.

## Transcript

**Pax** (2026-12-24 16:48Z):

**Frame.** mago#1874: in hydrai.org's reference client (`examples/hydra-client`), a resource shows its nested blank nodes (the entry point's three `hydrai:ExampleQuery` objects and the `hydra:IriTemplate`) instead of "(empty)". You've already decided to make this its own small change: one story for the builder, a spec PR into hydrai.org main, and then a hydrai-cloud pin bump in mago-mcp under mago#1867. This session settles where the fix goes and how it's guarded.

**What the code shows** (origin/main, f30e22e):
- `renderTerm` in `src/execute/dispatch.ts:314` *already* follows blank nodes two levels deep. It just never finds their children, because `renderResource` hands it `graph.describe(iri)`, and that returns only `store.getQuads(namedNode(iri), …)` (`src/rdf/session-graph.ts:319`). A blank node can't be passed to `describe` at all, because it takes an IRI string.
- Your Mago entry-point fixture is already in the repo (`test/fixtures/mago-entrypoint.json`), with the three ExampleQuery objects and the IriTemplate plus its mapping. A scenario can use it as it is.
- `renderResource` is the only non-test caller of `describe`.
- **One catch:** `examples/hydra-client` is a vendored copy of MagoTech's `src/Web/HydraClient` (`UPSTREAM.md`). Running `npm run sync` puts upstream's text back over any local edit to a pristine file. The documented guard is to pin the changed lines in `test/local-changes.test.ts`, so a sync that drops them fails. (Side finding: `query-remote-only` changed `src/query/engine.ts` without pinning anything. That goes to options, since the freeze is on.)

**The question: where does the fix go?**

- **(A) `describe` returns the subject's concise bounded description.** That means the subject's quads plus, recursively, the quads of every blank node it reaches, with each blank node visited once, so a cycle ends. This is the standard meaning of "describe" (W3C's CBD note) and a one-place change in `session-graph.ts`. The renderer stays as it is, and its existing depth cap still bounds the output. **My lean.**
- **(B) Leave `describe` alone and give the renderer a way to read a blank node's quads**, for example a new `SessionGraph` method that `renderTerm` calls. That's narrower in meaning but touches two files and the interface, and it puts the walk in the renderer, where the depth cap is the only cycle guard.

Either way, the changed lines get pinned in `local-changes.test.ts`, and a scenario feeds the Mago fixture through `get_resource` and expects the intent, queryText and overEndpoint of all three examples, plus the IriTemplate's template and mapping. Changing MagoTech's upstream copy stays out of scope.

Is it (A)?

**Michael** (2026-12-24 16:49Z):

I agree with A

**Pax** (2026-12-24 16:50Z):

We're going with (A). Here's the readback for your final yes before I write it.

**Story: `render-nested-blank-nodes`** in carducci/hydrai.org, base `main`, builds on nothing.
- **Outcome:** `get_resource` on Mago's entry point shows all three ExampleQuery objects (intent, queryText, overEndpoint) and the IriTemplate (template, mapping) instead of "(empty)".
- **Parent:** feature mago#1869, "SPARQL through the Mago MCP connector". Its first story, `query-remote-only` (mago#1870), was the same kind of hydrai.org change: a fix upstream, then a pin bump in mago-mcp. Epic mago#1749 stays above it.

**Decided**
- `SessionGraph.describe(iri)` returns the subject's concise bounded description: its own quads, plus the quads of every blank node it reaches, followed recursively. Each blank node is visited once, so a cycle ends. (Your call: one place, and the standard meaning of "describe".)
- `renderTerm` and its depth cap stay as they are. The cap still bounds what gets printed.
- An IRI object is never followed. Only blank nodes are, so a description never pulls in another resource.
- The changed lines in `session-graph.ts` are pinned in `test/local-changes.test.ts`, per `UPSTREAM.md`, so `npm run sync` can't silently undo them.

**Scenarios** (these become the tests)
- The Mago fixture through `get_resource`: all three intents, queryTexts and overEndpoints appear, the IriTemplate's template and mapping variable appear, and "(empty)" does not.
- Two blank nodes that point at each other: `describe` returns, each quad once.
- A blank node pointing at a named resource: that resource's own quads are not included.

**Variances:** none. **Open:** none.
**Out of scope:** carrying the change into MagoTech's upstream HydraClient; the pin bump and turning `it.fails` into `it` (that's mago#1867's next round); `replaceSubject` leaving orphaned old blank nodes behind (they're unreachable, so nothing renders them).
**Before it starts:** nothing. **QA:** hydrai.org has no lane. The proof is `npm test` and `npm run build`. I walk you through the built PR, then you merge it.

**Intent I'll write:** you want an assistant using the Mago connector to see what the entry point actually advertises, starting with its example queries. You'd hate to see the fix forked into mago-mcp, or a description that follows IRIs and drags other resources into the context.

```mermaid
graph LR
  S["mago#NEW render-nested-blank-nodes<br/>hydrai.org, base main"] --> P["mago#1867 pin bump in mago-mcp<br/>(waits: mago#NEW)"]
  P --> Q["your re-QA of PR 696"]
```

Shall I write it?

**Michael** (2026-12-24 16:53Z):

go for it!

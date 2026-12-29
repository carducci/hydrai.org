# The capability ladder has a T4: a toolbox agents add to

## Why

Michael, 2026-12-28: "update the HydrAI capability model to include T4 - the hydrAI toolbox and the
ability for an agent to dynamically reshape their interface to optimize for tokens and accuracy".

The client grades an API from T0 to T3 by what it publishes (`src/vocab/tiers.ts`), shows the ladder
in its sidebar, and explains it in `how-it-works.html`. hydrAI 0.2 added tools and toolboxes, and
the client's prompt already tells an agent to look for a tool before it writes a query. The ladder
stops short of both: an API with a toolbox reports the same T3 as one without.

## What Changes

- The client reads from the entry point whether the API names a toolbox (`hydrai:toolbox`), and from
  the vocabulary whether that toolbox takes a `POST`.
- An API on T3 with both reports T4. With a toolbox that takes no `POST`, or none, it stays on T3,
  and the note under the ladder says what is missing.
- The sidebar lists the T4 rung, and `how-it-works.html` explains it.

## Capabilities

### New Capabilities

- `capability-tiers`: how the client grades an API by what it publishes, and what it says about the
  next rung.

### Modified Capabilities

None.

## Impact

- `examples/hydra-client`: `src/vocab/tiers.ts`, `src/rdf/terms.ts`, `public/how-it-works.html`, tests.
- An API on T3 now sees a note about T4 where the note was empty.
- No vocabulary change, no new request at connect, no change to the agent's five controls.

## Out of scope

- The same change in MagoTech's upstream HydraClient. `test/local-changes.test.ts` keeps it here.
- mago-mcp's `hydrai-cloud` pin: its connector reports T4 once the pin moves.

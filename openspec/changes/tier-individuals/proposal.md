# The capability tiers are named individuals

## Why

Michael, 2026-12-28: "make the tiers named individuals in the hydrAI vocabulary".

The client grades an API from T0 to T4 and tells people and agents the result. The grade is a string
in `src/vocab/tiers.ts`. Nothing can look up what T3 means, or link to it, and hydrAI's own rule is
that a thing worth naming has an IRI.

## What Changes

- `agent#` declares `CapabilityTier`, and `T0` to `T4` as its named individuals. Each tier above T0
  names the one beneath it with `dcterms:requires`.
- The client's tiers are those IRIs. People still read `T3`; an MCP client's map also gives the IRI.
- A client test reads `vocab/agent.ttl` and fails when the client and the vocabulary disagree.
- The site has a page for the tiers.

## Capabilities

### New Capabilities

- `capability-tiers`: extended here with the terms (the change `toolbox-tier` introduces it).

### Modified Capabilities

None.

## Impact

- `vocab/agent.ttl` and its tests; the merge publishes six new term IRIs, which are stable from then on.
- `examples/hydra-client`: `src/rdf/terms.ts`, `src/vocab/tiers.ts`, `src/main.ts`,
  `src/ui/capability-panel.ts`, `mcp/session.ts`, tests.
- `site/docs/capability-tiers.md`, the docs navigation, the vocabulary design note.

## Out of scope

- A property by which an API states its own tier (design D3).

## Builds on

`toolbox-tier` (PR 15), which adds T4.

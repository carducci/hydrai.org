# Tasks

## 1. The terms

- [x] 1.1 Test in `vocab/vocab.test.mjs` that `CapabilityTier` has exactly T0 to T4, labelled, defined and in order; then declare them in `vocab/agent.ttl` (design D1, D2); proof: `npm run test:vocab`

## 2. The client

- [x] 2.1 Add `test/tier-vocabulary.test.ts` (design D4), then make the client's tiers the IRIs; proof: `npm test`
- [x] 2.2 Give the IRI in the MCP map's tier line; proof: `npm test`

## 3. The site

- [x] 3.1 Add `site/docs/capability-tiers.md`, its navigation entry, and the terms in the design note; proof: `npm run build`, `npm run test:style`

## 4. Verify

- [x] 4.1 `npm test` and `npm run build` at the repository root pass
- [x] 4.2 `openspec validate tier-individuals --strict` passes

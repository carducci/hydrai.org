# Tasks

## 1. The rung

- [ ] 1.1 Add the scenarios of `capability-tiers` to `test/tiers.test.ts`; they fail against today's `assessTier`; proof: `npm test`
- [ ] 1.2 In `src/vocab/tiers.ts`, read the toolbox (design D1, D2) and add T4 to `assessTier` and `describeLadder`; proof: `npm test`
- [ ] 1.3 Let `test/live-connect.test.ts` accept T4 as the top rung; pin the new lines in `test/local-changes.test.ts`; proof: `npm test`

## 2. The page

- [ ] 2.1 Explain T4 in the ladder of `public/how-it-works.html`; proof: `npm run build`

## 3. Verify

- [ ] 3.1 `npm test` and `npm run build` at the repository root pass
- [ ] 3.2 `openspec validate toolbox-tier --strict` passes

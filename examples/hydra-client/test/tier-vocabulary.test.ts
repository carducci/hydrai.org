import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { Parser, Store } from 'n3'
import { describe, expect, it } from 'vitest'

import { HYDRAI, RDF } from '../src/rdf/terms'
import { TIERS, tierName } from '../src/vocab/tiers'

/**
 * The client's tiers are the ones hydrAI's vocabulary declares, in its order (tier-individuals, D4).
 *
 * The client never fetches the vocabulary, so nothing at run time would notice the two drifting apart.
 * This file is downstream-only: upstream has no `vocab/`.
 */
const vocabulary = new Store(
  new Parser().parse(readFileSync(fileURLToPath(new URL('../../../vocab/agent.ttl', import.meta.url)), 'utf8')),
)
const REQUIRES = 'http://purl.org/dc/terms/requires'

describe('the client grades with the vocabulary’s tiers', () => {
  it('knows every tier agent# declares, and no other', () => {
    const declared = vocabulary.getSubjects(RDF.type, HYDRAI.CapabilityTier, null).map((s) => s.value)
    expect([...TIERS].sort()).toEqual(declared.sort())
  })

  it('has them in the order agent# requires them', () => {
    TIERS.forEach((tier, index) => {
      const requires = vocabulary.getObjects(tier, REQUIRES, null).map((o) => o.value)
      expect(requires).toEqual(index === 0 ? [] : [TIERS[index - 1]])
    })
  })

  it('shows people the short name', () => {
    expect(TIERS.map(tierName)).toEqual(['T0', 'T1', 'T2', 'T3', 'T4'])
  })
})

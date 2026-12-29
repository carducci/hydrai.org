# Design

## Context

`agent#` already has two closed sets of individuals, `Runner` (`Server`, `Client`) and `CacheScope`:
a class whose comment names its instances, and an `owl:NamedIndividual` for each. The tiers follow
that pattern.

## Goals / Non-Goals

**Goals:** each tier has an IRI with a definition, and the client uses it.

**Non-Goals:** changing how an API is graded.

## Decisions

### D1. The names are T0 to T4

They are the names the client and its page already use. The cost is that a published IRI is stable,
so a rung cannot later be put between two others without a name out of sequence. Names such as
`ToolboxTier` would avoid that, and nobody uses them.

### D2. The order is `dcterms:requires`

Each tier requires the tier beneath it, which is what Dublin Core's term says: a related resource
"required by the described resource to support its function, delivery, or coherence". The vocabulary
references a maintained standard's term where it has the meaning, so no term is minted for the order.

### D3. No property states an API's tier

A tier is a client's finding. T3 is graded on whether the endpoint answers, which the API cannot
vouch for, and no client reads such a claim. The earned-term test asks for one that does.

### D4. The client holds the IRIs, and a test holds them to the vocabulary

The client does not fetch hydrAI's vocabulary at run time, so `terms.ts` names the tiers like every
other term it reads. `test/tier-vocabulary.test.ts` compares them, in order, with `agent.ttl`.

### D5. The version stays 0.2

0.2 is marked a draft, and these terms only add to it.

## Risks / Trade-offs

- The text of the MCP map's tier line changes: `Capability tier: T3 <https://hydrai.org/ns/agent#T3>.`
  mago-mcp has the old line only as sample text in a test.

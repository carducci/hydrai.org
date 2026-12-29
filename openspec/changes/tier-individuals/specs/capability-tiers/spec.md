# Spec Delta

## Purpose

How the client grades an API by the documents and controls it publishes, and the terms that name
each grade.

## ADDED Requirements

### Requirement: Each tier is a named individual

`agent#` SHALL declare the class `CapabilityTier` and exactly five named individuals of it, `T0` to
`T4`, each with a label and a definition. Each tier above `T0` SHALL name the tier beneath it, and
only that one, with `dcterms:requires`.

#### Scenario: Reading the ladder from the vocabulary

- **WHEN** a reader starts at `T4` and follows `dcterms:requires`
- **THEN** it reaches `T3`, `T2`, `T1` and `T0` in that order, and stops

### Requirement: The client's tiers are the vocabulary's

The client SHALL identify a tier by its `agent#` IRI, and its tiers MUST be the ones `agent#`
declares, in the same order. It SHALL show people the tier's short name.

#### Scenario: The client and the vocabulary disagree

- **WHEN** a tier is added to the client or to `agent#`, and not to the other
- **THEN** `npm test` fails

#### Scenario: An MCP client connects

- **WHEN** `connect` grades an API T0
- **THEN** the map names the tier `T0` and gives `https://hydrai.org/ns/agent#T0`

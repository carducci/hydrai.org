---
layout: doc.njk
title: Vocabulary design note
description: The design rationale behind HydrAI, covering the earned-term test, the namespace architecture, the terms, and the wire posture.
---

# Vocabulary design note

<p class="lede">Why HydrAI exists, how the namespace is organized, and the reasoning behind every term. This is the design behind what you can <a href="/ns/agent">browse in the namespace</a>.</p>

## 1. Thesis

Hydra describes hypermedia APIs well for generic REST clients. An LLM agent is a different consumer, and HydrAI adds the handful of affordances it needs, no more. HydrAI is a *conservative superset* of Hydra core: everything Hydra can express, plus the agentic last mile, presented as one vocabulary rather than a dozen you assemble yourself.

## 2. The earned-term test

A term is minted into HydrAI only when **both** hold:

1. **No existing standard says it on hydrAI's surface.** Not Hydra, not SHACL, not VoID, not schema.org. Where DCAT or SKOS has the meaning, hydrAI remints the term and maps it with an axiom (section 6), so the meaning is borrowed and only the name is new.
2. **A real client already needs it.** The reference implementation is blocked, or paying for the term's absence with hand-written orchestration.

Every term's definition records its "why not the existing thing." This is the guard against sprawl: a vocabulary that keeps its own growth honest.

## 3. Why the gap is real

Hydra was built for machines that *navigate* a hypermedia API. An agent does two things Hydra never had to serve:

- **It learns from examples.** Few-shot is the single most effective agent technique. Hydra has prose comments, but nothing that carries an *(intent, query, expected-shape)* tuple as data.
- **It plans and acts.** It wants to know whether an operation is reversible, expensive, or idempotent *before* it fires. Hydra describes an operation's method, input, and output, and stops.

These are not bugs in Hydra. They are a generational mismatch. The agent arrived after the spec did.

## 4. Namespace architecture: partition by governance contract

Published at `https://hydrai.org/`, the namespace is partitioned. **A partition earns existence by having a distinct governance contract (ownership + stability + mission), never by grouping thematically related terms.** That rule is the guard against reintroducing the dozen-vocabulary zoo under one domain.

```
   https://hydrai.org/
   │
   ├── ns/core#   STEWARDSHIP   the orphaned vocabularies HydrAI adopts
   │              today: Hydra (dormant). owl:equivalentClass/Property → canonical
   │              hydra: IRIs. frozen; the "picked-up torch."
   │
   └── ns/agent#  INVENTION     the agentic gap HydrAI owns outright
                  today: greeting, exampleQuery, tools, toolboxes, categories,
                  run-time values, cache policy, capability tiers.
                  0.2, evolving as the reference client demands a term.

   VoID · SHACL · JSON-LD · schema.org  →  REFERENCED, never mirrored, never a partition.
   DCAT · SKOS · Dublin Core · PROV     →  MAPPED from agent# terms, never a partition.
```

How a term is assigned: by authority, not by theme. One question decides it:

```
   Does an existing vocabulary already define this term?
   │
   ├── YES, actively maintained     →  REFERENCE it   (schema.org, SHACL, VoID)
   │                                   stays in ITS namespace; HydrAI only points at it.
   │
   ├── YES, but orphaned / dormant  →  STEWARD it      →  ns/core#
   │                                   (Hydra, today) re-assert via equivalence; nothing else.
   │
   ├── YES, and an agent needs it   →  REMINT and MAP  →  ns/agent#
   │   on hydrAI's surface             (Category ≡ skos:Concept, Tool ⊑ dcat:DataService)
   │                                   hydrAI's own IRI on the wire, an axiom pointing out.
   │
   └── NO: HydrAI names it first    →  INVENT it       →  ns/agent#
                                       (greeting, exampleQuery, NamedQuery…) define it fully.
```

The rule of record: **reference the living, steward the orphaned, invent the genuinely absent.** The boundary is observable, not a judgement: a `core#` term carries *only* an equivalence axiom to Hydra; an `agent#` term carries real definitional axioms, and its mapping axioms always point out of hydrAI and never at Hydra; a referenced term is not declared here at all.

Path form is **locked**: `https://hydrai.org/ns/core#` and `https://hydrai.org/ns/agent#`. Term IRIs are stable forever. Suggested prefixes: `hydrai:` → `ns/agent#`, `hcore:` → `ns/core#`.

## 5. The terms

| Need | Near-miss standards | Why they fall short | Term |
| --- | --- | --- | --- |
| **Orientation** | MCP `instructions`; `rdfs:comment` | MCP's `instructions` belongs to one protocol's connection, and a greeting to the API (the API's own MCP server can send its greeting as `instructions`); `rdfs:comment` is not agent-directed | [`greeting`](/docs/greeting/) |
| **Worked examples** | SPARQL SD; `void:exampleResource` | Nothing carries *(intent, query, endpoint)* as data | [`exampleQuery`](/docs/example-query/) → `intent`, `queryText`, `overEndpoint` |
| **Range / bound** | Hydra `IriTemplateMapping` | Two vars on one property are two equalities; cannot say "≥" | `lowerBoundOf` / `upperBoundOf` *(harvest pending)* |
| **Action semantics** | HTTP idempotency; schema.org `Action` | `hydra:operation` carries no consequence metadata | `reversibility`, `sideEffect`, `cost` *(harvest pending)* |
| **User context** | Solid WebID; PROV | None models evolving, consent-scoped relationship state | *deferred* |

Two terms are the most justified because the client already pays for their absence: **bounds** (they block query routing) and **examples** (few-shot is the most effective agent technique, and advertising it turns hand-written orchestration into served, versioned, projectable content). The 0.1 vocabulary ships `greeting` and `exampleQuery` first, each with a reference consumer.

### Added in 0.2: tools

An agent also needs to *use* what an API offers, and to find the right thing among many. 0.2 adds, by group:

| Group | Terms | Mapped to |
| --- | --- | --- |
| [**Tools**](/docs/tools/) | `Tool`, `QueryTool`, `SearchTool`, `SparqlTool`, [`NamedQuery`](/docs/named-query/), `TransformTool`, `Template`; `runBy` with `Server` and `Client`; `result`, `resultClass`, `revisionOf`, `creator` | `Tool` ⊑ `dcat:DataService`; `revisionOf` ≡ `prov:wasRevisionOf`; `creator` ≡ `dcterms:creator` |
| [**Toolboxes**](/docs/toolboxes/) | `Toolbox`, `tool`, `toolbox`, `affordance`, `appliesTo` | `Toolbox` ⊑ `dcat:Catalog`; `tool` ⊑ `dcat:service` |
| [**Categories**](/docs/toolboxes/#categories) | `Category`, `CategoryScheme`, `broader`, `inScheme`, `theme`; the seed scheme `purposes` with `report`, `briefing`, `lookup`, `export` | ≡ `skos:Concept`, `skos:ConceptScheme`, `skos:broader`, `skos:inScheme`, `dcat:theme` |
| [**Run-time values**](/docs/run-time-values/) | `RunTimeValue`, `valueType`, `default` | |
| [**Cache policy**](/docs/cache-policy/) | `CachePolicy`, `cachePolicy`, `cacheScope` with `PrivateCache`, `SharedCache`, `NoStore`; `maxAge`, `staleWhileRevalidate`, `expiresAt` | the directives of RFC 9111 and RFC 5861, named in each comment |
| [**Capability tiers**](/docs/capability-tiers/) | `CapabilityTier` with `T0`, `T1`, `T2`, `T3`, `T4` | ordered by `dcterms:requires` |

Shapes: `ToolShape`, `NamedQueryShape`, `ToolboxShape`, `CachePolicyShape`. `ExampleQuery` and its terms are unchanged.

## 6. Superset via equivalence, and the wire posture

HydrAI is a **conservative superset of Hydra core**. Two mechanisms deliver two different things:

- **The ontology superset**: `core#` mirrors every Hydra core term with an `owl:equivalentClass` / `owl:equivalentProperty` axiom, so the claim "HydrAI ⊇ Hydra" is *provable* for reasoners.
- **The curated `@context`**: friendly compact keys (`member`, `exampleQuery`, `sparqlEndpoint`) expand to the right vocabulary's canonical IRI, so an adopter learns one vocabulary.

This is how [schema.org](https://schema.org/) won: an opinionated, curated, single-namespace re-presentation that hid the underlying zoo behind one legible surface.

- **Mapping out, as schema.org does**: where hydrAI needs a term another living vocabulary already has, it mints its own IRI and maps it. Its published vocabulary says `schema:DataCatalog` is `owl:equivalentClass` `dcat:Catalog`; hydrAI's says `hydrai:Category` is `owl:equivalentClass` `skos:Concept`. Equivalence where the meaning is the same, subclass or subproperty where hydrAI's term is narrower (`Tool` ⊑ `dcat:DataService`). The axiom always has the hydrAI term as its subject; hydrAI never asserts anything about another vocabulary's terms, and `agent#` never names Hydra. A client that knows DCAT, SKOS, Dublin Core, or PROV learns hydrAI's terms from these axioms.

**Wire posture.** The rule is about the `core#` mirror, not about `hydrai:` wholesale:

- **`core#` stays off the wire.** The API keeps serving canonical `hydra:` IRIs, so pure-Hydra clients keep working. The equivalence ontology sits behind them as the formal backbone.
- **`agent#` rides the wire**, but only in the discovery/documentation surfaces that carry it (the ApiDocumentation, the entry point), not smeared across every resource. Invention terms have no canonical alternative, so to use `greeting` / `exampleQuery` at all, they must be emitted.

## 7. The greeting, and the injection surface it opens

A greeting and an example query are server-controlled content that flows into an agent's context, the textbook prompt-injection surface. HydrAI's answer is a **client posture, not per-term typing**: because injection rides on ordinary data too, you cannot type your way to safety. All server content is untrusted by default (fail-closed), and a verifiable proof upgrades a value's *attribution*, never its *authority*. This is important enough to have [its own page](/docs/safety/).

## 8. Versioning

Term IRIs are stable across versions; the version lives on the ontology, never in a term IRI. Because `agent#` will change before 1.0, **pin the context version you build against.** The `core#` mirror, by contrast, is frozen; you can only steward a vocabulary that will not move under you.

## 9. Relationship to existing work

HydrAI is a curator first and an inventor only at the gap. If you learn nothing else here, learn these; HydrAI is a friendly front door to them:

- **[Hydra Core](https://www.hydra-cg.com/spec/latest/core/)**: the vocabulary HydrAI stewards.
- **[JSON-LD](https://www.w3.org/TR/json-ld11/)**: JSON as linked data, the substrate.
- **[SHACL](https://www.w3.org/TR/shacl/)**: shapes and constraints; how HydrAI declares (and caps) valid values.
- **[VoID](https://www.w3.org/TR/void/)**: dataset description, including SPARQL endpoints.
- **[DCAT 3](https://www.w3.org/TR/vocab-dcat-3/)**: catalogues and data services; every hydrAI tool is a `dcat:DataService`, every toolbox a `dcat:Catalog`.
- **[SKOS](https://www.w3.org/TR/skos-reference/)**: concept schemes; hydrAI's categories are SKOS concepts under hydrAI's names.
- **[Dublin Core](https://www.dublincore.org/specifications/dublin-core/dcmi-terms/)** and **[PROV](https://www.w3.org/TR/prov-o/)**: who made a tool, and which tool it revises.
- **[RDF / RDFS](https://www.w3.org/TR/rdf11-concepts/)**: the graph model and the `label` / `comment` / `isDefinedBy` / `seeAlso` that make every term a doorway.

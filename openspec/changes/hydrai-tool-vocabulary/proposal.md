# Tools and toolboxes: hydrAI 0.2

## Why

HydrAI 0.1 describes how an agent reads an API: a greeting and example queries. Agents also need to
**use** things an API offers, and to find the right one among many: a stored query today; later
workflows, state machines, code modules and RPC functions. This change gives hydrAI a general
notion of a **tool**, the first concrete kind (`NamedQuery`, after Sletten's *Named Query* pattern
and gonk's scripts), the **toolbox** that holds tools, **categories** to find them by, **run-time
values** and **cache policy**. Tools and toolboxes are linked data, so an agent finds them by
hypermedia or by SPARQL: the toolbox is a knowledge graph.

The epic, its intent and the session that decided it are in carducci/MagoTech,
`openspec/epics/named-queries/`. Mago is the reference server; this repository's client is the
reference consumer.

## What Changes

- `agent#` gains, at version 0.2:
  - **Tools**: `Tool` ⊑ `dcat:DataService`, `QueryTool`, `SearchTool`, `SparqlTool`, `NamedQuery`,
    `TransformTool`, `Template`; `runBy` with `Server` and `Client`; `result`; `resultClass`;
    `revisionOf` ≡ `prov:wasRevisionOf`; `creator` ≡ `dcterms:creator`.
  - **Toolboxes**: `Toolbox` ⊑ `dcat:Catalog`; `tool` ⊑ `dcat:service`; `toolbox`; `affordance`;
    `appliesTo`.
  - **Categories**: `Category` ≡ `skos:Concept`, `CategoryScheme` ≡ `skos:ConceptScheme`, `broader`
    ≡ `skos:broader`, `inScheme` ≡ `skos:inScheme`, `theme` ≡ `dcat:theme`; the seed scheme
    `purposes` with `report`, `briefing`, `lookup` and `export`.
  - **Parameters and values**: `valueType`, `default`, `RunTimeValue`.
  - **Caching**: `CachePolicy`, `cachePolicy`, `cacheScope` with `PrivateCache`, `SharedCache`
    and `NoStore`, `maxAge`, `staleWhileRevalidate`, `expiresAt`.
  - Mapped as schema.org maps: `owl:equivalentClass` and `owl:equivalentProperty` where the meaning
    is the same, subsumption where hydrAI's term is narrower. The PURITY test allows equivalences
    from `agent#` terms to vocabularies outside hydrAI and Hydra; `agent#` still never names Hydra.
  - Shapes for tools, named queries, toolboxes and cache policies.
- The site says what hydrAI is for now: agents get tools as well as resources, define their own,
  and find them in a toolbox that is itself linked data. The landing page, the vision, the opinions,
  the vocabulary page, getting started, the MCP page and the README carry that intent, in the voice
  of `STYLE.md`, which a new check in `npm test` holds the site to.
- `ExampleQuery` and its terms stay exactly as 0.1 defines them (their place among tools is open
  on GitHub Discussions).
- Doc pages for tools, named queries, toolboxes and categories, run-time values and cache policy;
  the example-query page gains the collection-documentation convention; Opinions gains its line.
- The reference client's `sparql` control tells the agent to look for a tool first, and
  `search_collection` leaves a parameter with a run-time default unset.

## Impact

- Artifacts: `vocab/`, `site/`, `README.md`, `examples/hydra-client/src/`,
  `examples/hydra-client/test/`, `examples/hydra-client/README.md`.
- Systems: hydrai.org publishes 0.2 on merge (Azure Static Web Apps).
- People: none.

## Variances

None.

## Out of scope

- Properties for templates (`renderedBy`, what a template consumes and produces): ikigai's
  code-as-resource territory, explored later from its script and plan resources.
- `PlanTool`, client-run code tools (WASM), RPC tools: named as room on the tools page, not minted.
- Authority namespaces and external keys.
- Changing `ExampleQuery`.

## Before it starts

- Dax's router dispatches a story to carducci/hydrai.org: today it knows MagoTech and mago-mcp
  only. Pax, before the story is released.

## QA and release

No QA lane and no preview server (Michael, 2026-12-17: "We don't need to pay for a server to host
a vocab. We merge and deploy."). When the story's pull request is reviewed clean, Pax walks Michael
through it in a pax-interactive session (an `agenda:pax` item); Michael merges, and the merge
deploys hydrai.org.

## Builds on

None.

# Design: tools and toolboxes in hydrAI 0.2

## Context

- `vocab/agent.ttl` 0.1: `greeting`, `ExampleQuery`, `exampleQuery`, `intent`, `queryText`,
  `overEndpoint`, and their shapes. `site/docs/safety.md`: all server content is untrusted; query
  safety lives at execution.
- `vocab/vocab.test.mjs`, PURITY: `agent#` never names `hydra:` or `core#` IRIs and never uses
  `owl:equivalentClass`, `owl:equivalentProperty` or `owl:sameAs`. Every `agent#` term carries a
  label and a comment.
- The reference client has five constant controls: `follow`, `search_collection`, `get_resource`,
  `invoke` and `sparql` (`examples/hydra-client/src/agent/prompt.ts`).
- DCAT 3 (W3C Recommendation): `dcat:DataService` is "a collection of operations that provides
  access to one or more datasets or data processing functions"; `dcat:Catalog` is "a curated
  collection of metadata about resources", listing services with `dcat:service`; `dcat:theme` is a
  subproperty of `dcterms:subject`; a catalogue names its categories with `dcat:themeTaxonomy`,
  typically a `skos:ConceptScheme`; `dcat:endpointDescription` may be Hydra. The builder quotes the
  definitions from the Recommendation in the doc pages (task 2.1), not from this summary.
- Sletten, *Resource-Oriented Architectures: Patterns for Webs of Data*, 1.5 *Named Query*;
  the gonk book, "Scripts and sentences in gonk" (a query published at a name, content-addressed
  versions, parameters in its header, read-only).

## Decisions

### D1. A tool is a capability, and `runBy` carries the safety posture

`Tool` is anything an agent can use to act or to learn, described by an intent, a label, a creator,
its parameters, what it yields and a cache policy. `runBy` (`Server` or `Client`, instances of
`Runner`) says who executes it. The fail-closed rule of `safety.md` hangs on `runBy Client`: an
agent never runs client-run content verbatim, whatever its class. So a future client-run tool (a
WASM component: REST's code on demand) inherits the posture, and an agent reasoning only at the
level of `Tool` cannot mistake a recipe for a vetted callable.

```
Tool ⊑ dcat:DataService
├─ QueryTool              (a broad bucket; its subclasses narrow it)
│   ├─ SearchTool         a hydra:search template, described as a tool
│   └─ SparqlTool         queryText, overEndpoint
│       └─ NamedQuery     stored, content-addressed, runBy Server
└─ TransformTool
    └─ Template           named only; its properties are later work
```

`Tool` ⊑ `dcat:DataService` holds for every tool (Michael: "as long as that's all tools"), since
DCAT's definition covers data-processing functions and requires no network.

### D2. The modelling rule: a class if it changes how you call it

A class says how a tool is called (`SparqlTool`, `SearchTool`, `Template`); a **category** says only
how it is found. A saved report is a `NamedQuery` whose `theme` is `report`, not a `ReportTool`.
Purposes multiply and blur; a category scheme can be extended by any API with `broader`, and a
cross-API agent still finds every report.

### D3. Reminted and mapped, as schema.org does

HydrAI mints its own IRIs and puts them on the wire, and maps them to the vocabularies clients
already know, as schema.org does: its published vocabulary asserts `owl:equivalentClass` and
`owl:equivalentProperty` from its own terms to others' (`schema:DataCatalog` ≡ `dcat:Catalog`,
`schema:creator` ≡ `dct:creator`; 173 such axioms in `schemaorg-current-https.ttl`, read
2026-12-17), and keeps its own IRIs canonical. The axioms sit on hydrAI's subjects and point out;
hydrAI never asserts anything about another vocabulary's terms.

Equivalence where the meaning is the same; subsumption where hydrAI's term is genuinely narrower:

| `agent#` | Axiom | Why |
|---|---|---|
| `Category`, `CategoryScheme` | ≡ `skos:Concept`, ≡ `skos:ConceptScheme` | the same thing |
| `broader`, `inScheme` | ≡ `skos:broader`, ≡ `skos:inScheme` | the same relation |
| `theme` | ≡ `dcat:theme` | the same relation |
| `creator` | ≡ `dcterms:creator` | the same relation |
| `revisionOf` | ≡ `prov:wasRevisionOf` | the same relation |
| `Tool` | ⊑ `dcat:DataService` | every tool is a data service; not every data service is an agent's tool |
| `Toolbox` | ⊑ `dcat:Catalog` | a catalogue of tools only |
| `tool` | ⊑ `dcat:service` | from a toolbox to a tool only |

A DCAT-, SKOS- or Dublin Core-aware client learns hydrAI's terms from these.

**PURITY changes to match.** The test today forbids every equivalence axiom in `agent#`, because
equivalence was only ever used to mirror Hydra, in `core#`. It becomes: `agent#` never names a
`hydra:` or `core#` IRI (unchanged), and an equivalence axiom in `agent#` has an `agent#` subject
and an object outside hydrAI and Hydra. Mirroring Hydra stays `core#`'s alone, with its bijection
test unchanged.

So `agent#` still says nothing about `hydra:`: `Toolbox` is not declared a `hydra:Collection`, and
`SearchTool` not a `hydra:IriTemplate`. A server types its resources with both
(`"@type": ["hydrai:Toolbox", "hydra:Collection"]`), and the toolbox page says so.

Closer cousins are named on the tools page with `rdfs:seeAlso` only: W3C WoT's
`td:ActionAffordance` and schema.org's `potentialAction`. A `schema:Action` is a performed action,
not a capability, so no axiom.

### D4. Toolboxes, curated and derived alike

A `Toolbox` holds tools and toolboxes through `tool`. An API's entry point names its root toolbox
with `toolbox`. Whether a toolbox is curated (writable) or derived (computed) is said by the Hydra
operations it advertises, not by a second class. A `SearchTool` says with `resultClass` what
following it yields, so an agent knows a link leads to a toolbox before it follows it.

`affordance` links a class or a collection to tools or a toolbox of tools that apply to it;
`appliesTo` is the converse statement on a tool. An API documentation stays global when it uses
`affordance` to link a derived toolbox rather than listing per-caller tools.

### D5. Categories: a small shared seed, extended by APIs

`purposes` is a `CategoryScheme` with four categories, `report`, `briefing`, `lookup` and `export`,
each with a label and a definition. An API adds its own with `inScheme` its scheme and `broader` a
seed category. Without a shared seed, every API's "report" is its own island (Michael agreed).

### D6. Run-time values are a mechanism; their instances belong to APIs

`RunTimeValue` is a class: an IRI a server resolves when a request is served (a date, an instant).
A parameter's `default` may be one. HydrAI defines no instances: what "today" means, and in whose
time zone, is the API's (Mago declares `today`, `startOfWeek` and others). A client never invents a
value for a parameter whose default is a `RunTimeValue`; it leaves it unset.

`valueType` gives a parameter's datatype or `rdfs:Resource` for an IRI; `default` its default.

### D7. Cache policy, stated semantically

`CachePolicy` with `cacheScope` (`PrivateCache`, `SharedCache`, `NoStore`, instances of
`CacheScope`), `maxAge` and `staleWhileRevalidate` (`xsd:duration`) and `expiresAt` (a
`RunTimeValue` or an `xsd:dateTime`). Each comment names the RFC 9111 or RFC 5861 directive it
means. A server answers the policy as headers; it may narrow it (Mago caps every result at
private) and says so.

### D8. Named queries: what Mago serves, generically

`NamedQuery`: a `SparqlTool` with `runBy Server`, stored by the server and addressed by a hash of
its behaviour; `result` names the resource that runs it; `revisionOf` its predecessor. A server
runs every named query under the caller's authority through the same execution containment as an
ad-hoc query: the stored text is never trusted (the named-query page says why).

### D9. Example queries: unchanged, plus a convention

`ExampleQuery`, `exampleQuery`, `intent`, `queryText` and `overEndpoint` are unchanged. The
example-query page gains a convention: a collection's documentation SHOULD offer example queries
showing its members in SPARQL, one equivalent to the listing and one twin per `hydra:search`
template. Example queries teach; tools serve. Whether `ExampleQuery` is a tool stays open on
GitHub Discussions.

### D10. The client points agents at tools

The `sparql` control's description and the orchestration prompt tell the agent to look for a tool
(a toolbox from the entry point, a tool on a collection) before writing a query, and to publish a
query it will reuse. `search_collection` leaves a parameter with a `RunTimeValue` default unset.
These are lines in the generic client, not new controls.

### D11. The site states the new intent, in Michael's voice

What hydrAI is for changes with this release, so the pages that say what it is for change with it,
not only the reference pages. The intent, from the session:

- An agent gets **tools** as well as resources: capabilities described as linked data, which it calls
  instead of re-deriving the same work, saving tokens and turning a workflow it would improvise into
  one it repeats exactly.
- Agents **define their own** tools (a briefing, a report, a lookup), and a tool is portable: any
  agent in any environment that reads hydrAI can find and use it.
- The **toolbox is a knowledge graph**: an agent finds tools by walking toolboxes, by category, or by
  asking the graph, because tools and toolboxes are data. Build webs, not silos.
- Named queries are the first kind of tool; the vocabulary leaves room for others (templates,
  plans, client-run code) without minting them.

Where it lands:

| Page | What changes |
|---|---|
| `site/index.njk` | The hero's one-liner and lede name tools; the three thesis steps gain the fourth idea (agents bring their own tools) or fold it into the third |
| `site/docs/vision.md` | "Hydra's stable core, extended for the age of agents" lists tools and toolboxes among the gaps hydrAI fills |
| `site/docs/opinions.md` | Example queries teach, tools serve; a class if it changes how you call it, a category if it changes how you find it |
| `site/docs/vocabulary.md` | 0.2 and its new terms, by group |
| `site/docs/getting-started.md` | One step: expose a toolbox from the entry point |
| `site/docs/mcp.md`, `examples/hydra-client/README.md` | The client finds tools before writing a query |
| `README.md` | The one-paragraph intent |

Every reader-facing line follows `STYLE.md` (Michael's voice, condensed for this repository). Its
mechanical rules are checked, since people miss them: `site/style.test.mjs`, run by `npm test`, fails
on a spaced em dash or a single unpaired one, and on the redirect table's banned words and windups,
across `site/**/*.md`, `site/**/*.njk`, `README.md` and `examples/hydra-client/README.md`. Vocabulary
files and vendored client source are not prose and are out of its scope. Its first run will fail on
existing pages (the vision's "robust core"); the story fixes them.

## Enforcement

| Requirement | Sensor | Proof it fires |
|---|---|---|
| `agent#` never names Hydra | `vocab.test.mjs` PURITY | add `owl:equivalentClass hydra:Collection` to `Toolbox`: the test fails |
| Equivalences point out from hydrAI | the revised PURITY test | assert `dcat:theme owl:equivalentProperty hydrai:theme` (a foreign subject): the test fails |
| Every new term is declared, labelled and commented | a new test listing 0.2's terms, beside the 0.1 one; the completeness test | drop one term: the test fails |
| The alignments hold | a test reading each row of D3's table | remove one axiom: the test fails |
| The seed scheme has its four | a test of `purposes`' members | drop `export`: the test fails |
| Shapes constrain | a test validating a good and a bad named query against the shapes (n3 + a SHACL check already used, or a structural assertion if none is) | loosen `intent`'s cap: the test fails |
| Prose follows `STYLE.md`'s mechanical rules | `site/style.test.mjs` in `npm test` | add a spaced em dash to a page: the test fails |
| The client leaves run-time defaults unset | a Vitest case on `search_collection` | fill the default: the test fails |

## Open

- Whether `ExampleQuery` is a tool (Michael, on GitHub Discussions). This change does not depend
  on the answer.

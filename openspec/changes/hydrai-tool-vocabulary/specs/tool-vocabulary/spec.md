## ADDED Requirements

### Requirement: HydrAI defines tools, with runBy carrying the safety posture

`agent#` SHALL declare `Tool`, `QueryTool`, `SearchTool`, `SparqlTool`, `NamedQuery`,
`TransformTool` and `Template` as a class tree under `Tool`, and `runBy` with the runners `Server`
and `Client`. The client posture MUST be stated on `runBy Client`, not on any class.

#### Scenario: A named query is a tool

- **WHEN** a reasoner reads `agent#`
- **THEN** `NamedQuery` is a subclass of `SparqlTool`, `QueryTool`, `Tool` and `dcat:DataService`

#### Scenario: The posture follows the runner

- **WHEN** a reader looks up `Client`
- **THEN** its comment says client-run content is never run verbatim, and `safety.md` says the same

### Requirement: HydrAI's terms are mapped as schema.org maps its own

`agent#` SHALL map a term to another vocabulary with `owl:equivalentClass` or
`owl:equivalentProperty` when the meaning is the same, and `rdfs:subClassOf` or
`rdfs:subPropertyOf` when hydrAI's term is narrower, always with the `agent#` term as subject.
`agent#` MUST NOT name a `hydra:` or `core#` IRI.

#### Scenario: Equivalent to SKOS and DCAT

- **WHEN** a reader looks up `Category` and `theme`
- **THEN** `Category` is `owl:equivalentClass` `skos:Concept` and `theme` is
  `owl:equivalentProperty` `dcat:theme`

#### Scenario: Narrower than DCAT

- **WHEN** a reader looks up `Tool` and `Toolbox`
- **THEN** `Tool` is a subclass of `dcat:DataService` and `Toolbox` a subclass of `dcat:Catalog`

#### Scenario: An equivalence on a foreign subject

- **WHEN** `agent.ttl` asserts `dcat:theme owl:equivalentProperty hydrai:theme`
- **THEN** the PURITY test fails

#### Scenario: Hydra stays out of agent#

- **WHEN** `agent.ttl` declares `Toolbox` equivalent to `hydra:Collection`
- **THEN** the PURITY test fails

### Requirement: Toolboxes hold tools and are found from the entry point

`agent#` SHALL declare `Toolbox`, `tool`, `toolbox`, `resultClass`, `affordance` and `appliesTo`,
and the toolbox page SHALL say that a server types a toolbox as a `hydra:Collection` too and tells
curated from derived toolboxes by their operations.

#### Scenario: Knowing where a link leads

- **WHEN** a client reads a `SearchTool` whose `resultClass` is `Toolbox`
- **THEN** it can tell, before following it, that the result is a toolbox

### Requirement: Categories are found by theme, from a shared seed

`agent#` SHALL declare `Category`, `CategoryScheme`, `broader`, `inScheme` and `theme`, and the seed
scheme `purposes` with exactly `report`, `briefing`, `lookup` and `export`, each labelled and
defined.

#### Scenario: An API extends the seed

- **WHEN** an API declares a category with `inScheme` its own scheme and `broader` `report`
- **THEN** a client asking for tools themed `report` or narrower finds tools with the API's category

### Requirement: Run-time values are a mechanism without instances

`agent#` SHALL declare `RunTimeValue`, `valueType` and `default`, and MUST NOT declare any
`RunTimeValue` instance.

#### Scenario: A client meets a run-time default

- **WHEN** a parameter's `default` is an IRI typed `RunTimeValue`
- **THEN** the reference client leaves that parameter unset when the agent gives no value

### Requirement: Cache policy is stated in terms, mapped to RFC directives

`agent#` SHALL declare `CachePolicy`, `cachePolicy`, `cacheScope` with `PrivateCache`, `SharedCache`
and `NoStore`, `maxAge`, `staleWhileRevalidate` and `expiresAt`, each comment naming the RFC 9111 or
RFC 5861 directive it means.

#### Scenario: Reading a policy

- **WHEN** a reader looks up `maxAge`
- **THEN** its comment names `max-age` in RFC 9111 and its range is `xsd:duration`

### Requirement: Example queries are unchanged and gain a documentation convention

`ExampleQuery` and its terms SHALL stay as 0.1 defines them, and the example-query page SHALL
recommend that a collection's documentation offer example queries: one equivalent to its listing
and one per `hydra:search` template.

#### Scenario: 0.1 terms still validate

- **WHEN** the 0.1 test of the orientation terms runs
- **THEN** it passes unchanged

### Requirement: The site states hydrAI's intent in Michael's voice

The landing page, the vision, the opinions, the vocabulary page, getting started, the MCP page and
the READMEs SHALL say that hydrAI gives agents tools they can define, share and find in a toolbox
that is linked data, and every reader-facing line MUST follow `STYLE.md`, whose mechanical rules
`npm test` checks.

#### Scenario: A newcomer reads the landing page

- **WHEN** a reader who has never seen hydrAI reads the landing page's hero
- **THEN** it says agents get tools as well as resources, and links to the tools page

#### Scenario: A spaced em dash

- **WHEN** a page under `site/` contains ` — `
- **THEN** `npm test` fails naming the file and line

#### Scenario: A stock intensifier

- **WHEN** a page under `site/` says "seamlessly" or "unlock"
- **THEN** `npm test` fails naming the word, the file and the line

### Requirement: The reference client points agents at tools

The reference client's `sparql` control and orchestration prompt SHALL tell the agent to look for a
tool before writing a query and to publish a query it will reuse.

#### Scenario: Reading the control

- **WHEN** an agent reads the `sparql` control's description
- **THEN** it is told to check the API's toolbox and the collection's tools first

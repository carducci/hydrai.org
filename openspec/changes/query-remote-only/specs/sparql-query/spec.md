## ADDED Requirements

### Requirement: A server can forbid local query execution

`createHydraMcpServer` SHALL accept `localQueries`, default `true`. With `false`, a session's `sparql` tool MUST run a query only on a SPARQL endpoint that answered `connect`'s probe and that the sync check found in step, and MUST NOT materialise a collection for a query or load the local query engine. With the default, behaviour SHALL be unchanged.

#### Scenario: No endpoint answered

- **WHEN** a server with `localQueries: false` runs `sparql` in a session whose entry point advertises no endpoint, or one that did not answer the probe
- **THEN** the result refuses the query, says the server runs queries only on the API's SPARQL endpoint, no HTTP request is issued for it, and the local query engine is not loaded

#### Scenario: The endpoint is out of step

- **WHEN** a server with `localQueries: false` runs a query naming a class whose collection declares 3,467 members while the endpoint counts 10
- **THEN** the result refuses the query and states both counts, the only requests are the collection's first page and the endpoint's count, and the local query engine is not loaded

#### Scenario: The endpoint is in step

- **WHEN** a server with `localQueries: false` runs a query and the counts agree
- **THEN** the query is sent to the endpoint and its rows are returned, as without the option

#### Scenario: The default keeps the local path

- **WHEN** a server created without `localQueries` runs a query with no answering endpoint
- **THEN** the query runs locally over materialised collections, as before this change

### Requirement: The session map states where queries run

With `localQueries: false`, the session map's SPARQL line SHALL name the endpoint when one answered, and otherwise SHALL say that SPARQL is not available on this server; it MUST NOT say that queries run locally.

#### Scenario: No endpoint, remote only

- **WHEN** a session is composed with `localQueries: false` against an entry point that advertises no endpoint
- **THEN** the map says SPARQL is not available on this server, and does not contain "run locally"

#### Scenario: An answering endpoint

- **WHEN** a session is composed with `localQueries: false` and the advertised endpoint answers the probe
- **THEN** the map says SPARQL runs on that endpoint

## ADDED Requirements

### Requirement: A query's answer is read as JSON-LD where the endpoint serves it

The `sparql` tool SHALL ask the endpoint for `application/ld+json` first and `application/sparql-results+json`
second, and read the one that comes back. The rows shown for an answer MUST be the same from either.

#### Scenario: An endpoint that serves JSON-LD

- **WHEN** the endpoint answers a `SELECT` with a JSON-LD `rs:ResultSet` of three solutions
- **THEN** the result shows its variables as columns and its three rows in `rs:index` order

#### Scenario: A standard endpoint

- **WHEN** the endpoint answers the same request with `application/sparql-results+json`
- **THEN** the result shows its rows as before this change

#### Scenario: Neither

- **WHEN** the endpoint answers 200 with `text/html`
- **THEN** the result says the answer could not be read and names `text/html`

#### Scenario: Rows are not kept

- **WHEN** a `SELECT` is answered as JSON-LD
- **THEN** the session's store holds no statement from it

### Requirement: A next page offered as a query is shown whole

When a result set's `hydra:next` holds a `hydrai:queryText` over the session's endpoint, the result SHALL say
more rows follow and show that query unshortened, to be sent with `sparql` as it is. The client MUST NOT send
it unasked.

#### Scenario: A next query

- **WHEN** an answer's `hydra:next` holds a `hydrai:queryText` and the session's endpoint as
  `hydrai:overEndpoint`
- **THEN** the result ends with that query, character for character, and one request was made

#### Scenario: A next query for another endpoint

- **WHEN** the `hydrai:overEndpoint` is not the session's endpoint
- **THEN** the result says more rows follow at that endpoint, and does not offer the query for `sparql`

### Requirement: Rows the client does not list are never said to be held

When the client lists fewer rows than an answer holds, the result SHALL say which rows are listed and out of how
many, and how to ask for the others. It MUST NOT say that the unlisted rows are held.

#### Scenario: Sixty rows

- **WHEN** an answer with no `hydra:next` holds 60 rows
- **THEN** the result says rows 1 to 50 of 60 are listed, and names an aggregate, and `ORDER BY`, `LIMIT` and
  `OFFSET`, as the ways on

#### Scenario: An API that stores queries

- **WHEN** the API also declares an operation that takes a `hydrai:NamedQuery`
- **THEN** the result adds that publishing the query gives its result pages to follow

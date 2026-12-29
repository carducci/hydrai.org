## ADDED Requirements

### Requirement: overEndpoint names the endpoint of any query

`hydrai:overEndpoint` SHALL be defined as the endpoint a query runs against, with its IRI and type unchanged, and
the site SHALL document a next page given as a `hydrai:queryText` with its `hydrai:overEndpoint`.

#### Scenario: Reading the term

- **WHEN** a reader dereferences `hydrai:overEndpoint`
- **THEN** its definition is not limited to example queries

#### Scenario: Reading the pattern

- **WHEN** a reader opens the named query page
- **THEN** it shows a next page as an IRI and as a query, and says why the query has no IRI

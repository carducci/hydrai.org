## ADDED Requirements

### Requirement: A query in a write's echo is compared by meaning

The write check SHALL treat a sent and an echoed `hydrai:queryText` as the same when both parse as SPARQL and their parsed forms are equal apart from prefix and base declarations. When either does not parse, it SHALL compare them exactly. Every other predicate MUST be compared as before.

#### Scenario: A reprinted query

- **WHEN** a client writes `PREFIX ns: <https://mago.co/ns#> select ?e where { ?e a ns:Event }` and the echo holds `SELECT ?e WHERE { ?e <http://www.w3.org/1999/02/22-rdf-syntax-ns#type> <https://mago.co/ns#Event> . }`
- **THEN** the write is reported as persisted

#### Scenario: A different query

- **WHEN** the echo holds the same query with `ns:Contact` in place of `ns:Event`
- **THEN** the write is reported as not persisted, naming `hydrai:queryText`

#### Scenario: A dropped query

- **WHEN** the echo holds no `hydrai:queryText`
- **THEN** the write is reported as not persisted

#### Scenario: Another field

- **WHEN** a sent `rdfs:label` and its echo differ only in whitespace
- **THEN** the write is reported as not persisted, as before this change

## ADDED Requirements

### Requirement: A description carries its blank nodes

`SessionGraph.describe(iri)` SHALL return every quad in the data graph whose subject is the IRI, and, recursively, every quad whose subject is a blank node that is the object of a quad already returned. Each blank node MUST be expanded at most once, so a cycle of blank nodes ends, and each quad MUST appear once. A named node in object position MUST NOT be followed.

#### Scenario: Nested blank nodes are included

- **WHEN** the graph holds a resource whose property's value is a blank node, which in turn has a property whose value is another blank node
- **THEN** `describe` on the resource returns the resource's own quads, both blank nodes' quads, and nothing else

#### Scenario: A cycle of blank nodes ends

- **WHEN** the graph holds a resource pointing at blank node A, A pointing at blank node B, and B pointing back at A
- **THEN** `describe` returns, and holds each of those quads exactly once

#### Scenario: A named resource is not followed

- **WHEN** a resource's blank node has a property whose value is another resource's IRI, and that resource's quads are held too
- **THEN** `describe` on the first resource holds the quad naming the IRI, and none of the other resource's own quads

### Requirement: A rendered resource shows its nested values

A rendered resource (`get_resource`, and every other result rendered by `renderResource`) SHALL show the properties of the blank nodes its description holds, within the renderer's existing depth, instead of "(empty)".

#### Scenario: The Mago entry point's example queries

- **WHEN** `get_resource` renders the entry point of `test/fixtures/mago-entrypoint.json`
- **THEN** the result contains each of its three example queries' `intent`, `queryText` and `overEndpoint` values, the `hydra:search` template `http://localhost:1648/Api/User/Id/{userId}` and its mapping's variable `userId`, and does not contain "(empty)"

### Requirement: The change survives a sync from upstream

The lines of `src/rdf/session-graph.ts` that make `describe` follow blank nodes SHALL be listed in `test/local-changes.test.ts`, so that `npm run sync` putting upstream's `describe` back fails `npm test`, naming the file and the line.

#### Scenario: A sync drops the closure

- **WHEN** `src/rdf/session-graph.ts` no longer contains a pinned line
- **THEN** `npm test` fails in `test/local-changes.test.ts`, naming that file and line

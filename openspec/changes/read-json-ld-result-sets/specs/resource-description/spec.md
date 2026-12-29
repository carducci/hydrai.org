## ADDED Requirements

### Requirement: A result set's next page is offered to follow

When a resource typed `rs:ResultSet` carries a `hydra:next` IRI, `follow` and `get_resource` SHALL say after its
table that more rows follow, and give that IRI as the next page to read with `follow`.

#### Scenario: A page of a stored query's result

- **WHEN** `follow` reads an `rs:ResultSet` of 50 solutions whose `hydra:next` ends `/Result/Page/2`
- **THEN** the result lists 50 rows, then says more rows follow and gives that IRI once

#### Scenario: The last page

- **WHEN** `follow` reads an `rs:ResultSet` with no `hydra:next`
- **THEN** the result does not say that more rows follow

## ADDED Requirements

### Requirement: A result set renders as a table

`follow` and `get_resource` on a resource typed `rs:ResultSet` (the W3C result-set vocabulary) SHALL render it as a table: its `rs:resultVariable`s as columns, one row per `rs:solution` in `rs:index` order, each cell the `rs:value` of the binding for that variable, empty when unbound. An `rs:boolean` SHALL render as `true` or `false`.

#### Scenario: A SELECT result set

- **WHEN** `get_resource` reads a JSON-LD `rs:ResultSet` with variables `lead` and `fee` and three solutions given in the order index 3, 1, 2
- **THEN** the result shows the columns `lead` and `fee` and the rows in the order 1, 2, 3

#### Scenario: A result set with affordances

- **WHEN** the `rs:ResultSet` also carries a `hydra:operation` and a link to its tool
- **THEN** the table is shown, and the operation and the link are rendered after it as on any resource

#### Scenario: An unbound variable

- **WHEN** a solution has no binding for `fee`
- **THEN** that row's `fee` cell is empty and the row is still shown

#### Scenario: An ASK result set

- **WHEN** `follow` reaches an `rs:ResultSet` with `rs:boolean true`
- **THEN** the result shows `true`

#### Scenario: Other resources

- **WHEN** `get_resource` reads a resource that is not an `rs:ResultSet`
- **THEN** it renders exactly as before this change

### Requirement: A read that holds no RDF names its content type

When a 2xx response body yields no quads, `follow` and `get_resource` SHALL say which content type came back and that it holds no RDF the client reads, and MUST NOT answer only that nothing is held.

#### Scenario: A CSV body

- **WHEN** `get_resource` gets a 200 with `Content-Type: text/csv`
- **THEN** the result names `text/csv`

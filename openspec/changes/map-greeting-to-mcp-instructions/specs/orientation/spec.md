## ADDED Requirements

### Requirement: The vocabulary says how a greeting maps to MCP instructions

The definition of `greeting` in `agent.ttl` SHALL state that the API's own MCP server can deliver it as the
protocol's `instructions`. No published page SHALL say that MCP removed `instructions`.

#### Scenario: An adopter reads the definition

- **WHEN** a client fetches the vocabulary, or a person opens the greeting page or the namespace page
- **THEN** the definition of `greeting` names MCP `instructions` as a way to deliver it

#### Scenario: An adopter compares standards

- **WHEN** a person reads the Orientation row on the vocabulary page
- **THEN** it says `instructions` belongs to one protocol's connection, and does not say it died

### Requirement: Only the API's publisher delivers its greeting as instructions

The greeting page SHALL limit the mapping to an MCP server run by the API's own publisher, for the API it is
configured with. It SHALL say that a client connecting to an API it does not control keeps the greeting
quarantined, and that `instructions` grants a greeting no authority.

#### Scenario: A publisher ships an MCP server for its own API

- **WHEN** the publisher reads the greeting page
- **THEN** it says to send the published greeting unchanged, within the 500-character cap, and to send none
  rather than a shortened one

#### Scenario: A general client reads a stranger's greeting

- **WHEN** the author of a client that connects to any API reads the greeting or safety page
- **THEN** both say the greeting stays attributed, quarantined and never obeyed

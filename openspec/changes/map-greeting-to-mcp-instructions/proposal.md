# A greeting can be delivered as MCP instructions

## Why

`hydrai:greeting` and MCP's `instructions` carry the same thing: a short, agent-directed introduction to a
server. The vocabulary page names `instructions` as the near miss, and then says it "died with `initialize`".
It did not: MCP's 2026-07-28 schema has the field on the server's discovery result. Mago's MCP server is
about to deliver its API's greeting this way, and an adopter reading hydrai.org would not learn that they can.

## What Changes

- `greeting`'s definition says that the API's own MCP server can deliver it as the protocol's `instructions`.
- The greeting page explains the mapping, and who may use it: the API's publisher, never a general client
  passing on the greeting of an API it does not control.
- The vocabulary page's Orientation row gives the real reason `instructions` falls short: it belongs to one
  protocol's connection, and a greeting belongs to the API.
- The safety page says the client posture is unchanged.

## Capabilities

### New Capabilities

- `orientation`: what a greeting is for, and how it reaches an agent over MCP.

### Modified Capabilities

None.

## Resource map

Not needed: no new term. An existing one gains a documented use.

## Impact

- Artifacts: `vocab`, `site`
- No term, shape, IRI or version change. `examples/hydra-client` is unchanged.

## Non-goals

- An `owl:` or `skos:` mapping. MCP's `instructions` is a field of a protocol message with no IRI to map to.
- Passing greetings on as `instructions` in the reference MCP server, which connects to any API.

## Variances

None.

## Out of scope

- A term for skills.

## Before it starts

Nothing.

## Builds on

None.

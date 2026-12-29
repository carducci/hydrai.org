# Design

## Context

Read at `15b13c4` (`main`, 2026-12-28): `vocab/agent.ttl` defines `greeting` and `GreetingShape` (one string, 500
characters); `site/docs/greeting.md` renders the definition from it; `site/docs/vocabulary.md` holds the
Orientation row; `site/docs/safety.md` states the client posture; `examples/hydra-client/mcp` is an MCP server
that connects to any Hydra API. MCP's 2026-07-28 `schema.ts` declares `instructions?: string` on the server's
discovery result, described as "Natural-language guidance describing the server and its features".

## Decisions

### D1. Prose in the definition, not an axiom

The definition gains one last sentence: "The API's own MCP server can deliver it as the protocol's
`instructions`." The other vocabularies hydrAI maps to have IRIs; a field in a protocol message has none, and
minting one for MCP would be asserting terms that are not ours. The wording is fixed here, because a publisher's
copy of the vocabulary takes the same sentence.

*Alternative rejected:* a new `instructions` term. It would be a second name for `greeting`.

### D2. The publisher speaks for itself; a client does not

An MCP server that a publisher runs for its own API is that API speaking, so its greeting in `instructions` is
the publisher's own words in the publisher's own channel. A general client that did the same would put a
stranger's text where an agent looks for guidance. So the reference MCP server does not do it, and the page
says why.

*Alternative rejected:* leaving the limit unsaid. An adopter would copy the pattern into a general client.

### D3. No version change

No term, shape or IRI changes, so `owl:versionInfo` stays "0.2".

## Checks that hold each requirement

| Requirement | Check | Proof it fires |
|---|---|---|
| The vocabulary says how a greeting maps to MCP instructions | `vocab/vocab.test.mjs`: `greeting`'s comment names `instructions`; no page under `site/docs` says "died with" | restore the old row: fails |
| Only the API's publisher delivers its greeting as instructions | `vocab/vocab.test.mjs`: the greeting page has the section and links the safety page | remove the section: fails |

## Open

None.

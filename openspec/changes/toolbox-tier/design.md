# Design

## Context

`assessTier` grades from the connect-time graphs. The entry point is already held in
`GRAPHS.context` and the vocabulary in `GRAPHS.vocab`, so everything T4 needs is there at connect.

## Goals / Non-Goals

**Goals:** T4 is detected from what the API publishes, and an operator on T3 is told what T4 takes.

**Non-Goals:** fetching the toolbox, counting its tools, or adding a control.

## Decisions

### D1. T4 takes a toolbox and a way to add to it

The rung is the agent reshaping what the API offers it, so a read-only toolbox does not reach it: an
agent can use those tools and add none. `site/docs/toolboxes.md` already says how to tell the two
apart, by the operations advertised. This has the shape of T3, which takes an ontology and an
endpoint that answers.

### D2. Where a POST is looked for

Hydra lets an API document an operation in three places, and the client reads each: on the
`hydrai:toolbox` link itself, on a class of the toolbox, and on the toolbox node in the entry point
(`hydra:operation` or `hydra:supportedOperation`). The classes are the link's `rdfs:range`, any type
the entry point gives the toolbox, and always `hydrai:Toolbox`: hydrAI declares it the link's range,
in a vocabulary the client does not load. Mago uses the link and its range. An entry point may name
several toolboxes, and one that takes a `POST` is enough. A toolbox named by any other resource does
not count.
Any `POST` counts. What it makes (a tool, or a toolbox to hold tools) is the API's to say, in
`expects`.

### D3. Documented, not probed

T3 probes its endpoint with a free `ASK {}`. The only probe for a `POST` is a write, so the client
believes the documentation. A caller whose token cannot write still sees T4: the ladder grades the
API, not the token.

### D4. T4 takes T3

Every rung requires the ones beneath it. An agent on a lower rung still uses a toolbox it finds,
since the prompt says so at every tier.

## Risks / Trade-offs

- An API may document a `POST` it refuses. The agent meets the refusal when it publishes, as with
  any other write.

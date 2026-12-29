---
layout: doc.njk
title: Capability tiers
description: Five named tiers, T0 to T4, for how much a Hydra API publishes for an agent to work with, and what each one adds.
---
{% from "termref.njk" import termCard %}

# Capability tiers

<p class="lede">Two APIs can both speak Hydra and leave an agent with very different amounts to work with. A capability tier names how much an API publishes, so a client can say what it found and an operator can see what to publish next.</p>

## The ladder

A [`CapabilityTier`](/ns/agent#CapabilityTier) is one of five. Each takes everything beneath it:

| Tier | The API adds | What the agent gains |
|---|---|---|
| [`T0`](/ns/agent#T0) | a vocabulary of its classes and operations | it can act: this is the floor |
| [`T1`](/ns/agent#T1) | a JSON-LD context that resolves | payload keys have meanings, so it stops guessing at them |
| [`T2`](/ns/agent#T2) | a SHACL shapes graph | an invalid write is refused before a request is sent |
| [`T3`](/ns/agent#T3) | an ontology, and a SPARQL endpoint that answers | it can reason over classes, and the server does the arithmetic |
| [`T4`](/ns/agent#T4) | a [toolbox](/docs/toolboxes/) that takes a `POST` | it publishes the queries it repeats as [tools](/docs/tools/), and calls them |

The order is in the vocabulary too: each tier names the one beneath it with Dublin Core's `dcterms:requires`.

```turtle
hydrai:T4 a hydrai:CapabilityTier ;
    dcterms:requires hydrai:T3 .
```

## A finding, never a claim

A client works the tier out when it connects. T3 depends on an endpoint that answers, and an API cannot vouch for that in its own documents, so hydrAI has no property for an API to state its tier. The [generic agent](/agent/) shows the tier in its sidebar with the next step up, and the [MCP server](/docs/mcp/) gives the tier's IRI when it connects. [How this works](/agent/how-it-works.html) explains each tier at length.

## The definitions

{{ termCard(vocab.byLocal.CapabilityTier, 3) }}
{{ termCard(vocab.byLocal.T0, 3) }}
{{ termCard(vocab.byLocal.T1, 3) }}
{{ termCard(vocab.byLocal.T2, 3) }}
{{ termCard(vocab.byLocal.T3, 3) }}
{{ termCard(vocab.byLocal.T4, 3) }}

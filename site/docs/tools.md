---
layout: doc.njk
title: Tools
description: A hydrAI tool is a capability an agent can use, described as linked data. The class says how it is called, runBy says who runs it, and a category says how it is found.
---
{% from "termref.njk" import termCard, shapeCard %}

# Tools

<p class="lede">An API offers an agent resources to read. It can also offer tools: a stored query, and later a workflow, a template, or a piece of code. A tool is described as linked data, so an agent calls it instead of working the same thing out again, and finds it the way it finds anything else on a hypermedia API.</p>

## What a tool is for

An agent that writes the same SPARQL query every Monday spends the same tokens every Monday, and may write it a little differently each time. Published as a tool, the query is written once and run exactly. The agent that wrote it can publish it; any other agent, in any environment that reads hydrAI, can find it and use it.

A [`Tool`](/ns/agent#Tool) is anything an agent can use to act or to learn. It is described by an `intent` (one line, what it is for), a label, a [`creator`](/ns/agent#creator), its parameters, what it yields ([`result`](/ns/agent#result) and [`resultClass`](/ns/agent#resultClass)), and a [cache policy](/docs/cache-policy/).

## The tree

```
Tool ⊑ dcat:DataService
├─ QueryTool              a broad class; its subclasses narrow it
│   ├─ SearchTool         a Hydra search template, described as a tool
│   └─ SparqlTool         queryText, over an endpoint
│       └─ NamedQuery     stored, content-addressed, runBy Server
└─ TransformTool
    └─ Template           named only; its properties are later work
```

Every tool is a `dcat:DataService`. The W3C's [DCAT 3](https://www.w3.org/TR/vocab-dcat-3/) defines a data service as "a collection of operations that provides access to one or more datasets or data processing functions." That covers a stored query and a template alike, and asks for no network. The converse does not hold (not every data service is an agent's tool), so `Tool` is a subclass, not an equivalent.

[`NamedQuery`](/docs/named-query/) is the first kind of tool with a server behind it today.

## A class if it changes how you call it

The modelling rule: **a class says how a tool is called; a [category](/docs/toolboxes/#categories) says how it is found.** A `SparqlTool` is called by running SPARQL, a `SearchTool` by filling a template, a `Template` by handing it data. A saved report is a `NamedQuery` whose `theme` is `report`, never a `ReportTool`. Purposes multiply and blur; a category scheme grows with every API, and an agent working across APIs still finds every report.

## runBy: who runs it, and so how far to trust it

[`runBy`](/ns/agent#runBy) names the tool's runner: [`Server`](/ns/agent#Server) or [`Client`](/ns/agent#Client).

- A tool `runBy` `Server` runs on the server, under the caller's authority. The agent sends parameters and reads a result.
- A tool `runBy` `Client` hands the agent content to execute. That content came from a server, so the agent never runs it verbatim, whatever the tool's class; it is a candidate for the client's own gates, exactly as an [example query](/docs/example-query/) is.

The posture hangs on the runner, not on the class. An agent reasoning only at the level of `Tool` cannot mistake a recipe for a vetted callable, and a kind of tool hydrAI has not minted yet inherits the posture on the day it arrives. See the [safety posture](/docs/safety/).

## Room for what comes next

The tree leaves room it does not fill. A plan (a workflow, a state machine), code the client runs (a WebAssembly component: REST's code on demand), and remote procedure calls are all tools in this sense, and each will get its class when a working client needs it. `runBy Client` already says how an agent must treat the second.

## Cousins

Two vocabularies describe something close, and the namespace points at both with `rdfs:seeAlso`:

- W3C Web of Things' [`td:ActionAffordance`](https://www.w3.org/TR/wot-thing-description11/#actionaffordance), an action a Thing offers;
- schema.org's [`potentialAction`](https://schema.org/potentialAction), an action a thing affords.

Neither gets an equivalence axiom. A `schema:Action` is an action performed, not a capability on offer, and a Thing's affordance is scoped to that Thing.

## The definitions

{{ termCard(vocab.byLocal.Tool, 3) }}
{{ termCard(vocab.byLocal.QueryTool, 3) }}
{{ termCard(vocab.byLocal.SearchTool, 3) }}
{{ termCard(vocab.byLocal.SparqlTool, 3) }}
{{ termCard(vocab.byLocal.TransformTool, 3) }}
{{ termCard(vocab.byLocal.Template, 3) }}
{{ termCard(vocab.byLocal.runBy, 3) }}
{{ termCard(vocab.byLocal.Runner, 3) }}
{{ termCard(vocab.byLocal.Server, 3) }}
{{ termCard(vocab.byLocal.Client, 3) }}
{{ termCard(vocab.byLocal.result, 3) }}
{{ termCard(vocab.byLocal.resultClass, 3) }}
{{ termCard(vocab.byLocal.creator, 3) }}

{{ shapeCard(vocab.byLocal.ToolShape, 3) }}

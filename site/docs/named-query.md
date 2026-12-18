---
layout: doc.njk
title: NamedQuery
description: A NamedQuery is a SPARQL query a server stores and publishes at a name, run by the server under the caller's authority. The first kind of hydrAI tool.
---
{% from "termref.njk" import termCard, shapeCard %}

# `hydrai:NamedQuery`

<p class="lede">A SPARQL query a server stores and publishes at a name, so an agent runs it by following a link instead of writing it again. The first kind of <a href="/docs/tools/">tool</a>.</p>

## What it is for

The pattern is Brian Sletten's *Named Query* (*Resource-Oriented Architectures: Patterns for Webs of Data*, section 1.5): give a query a name on the web, and the query becomes a resource like any other, one a client can link to, cache, and describe. An agent that has worked out how to answer "sales this week, by region" publishes the query once. From then on, it (or any other agent) runs it in one request, for a few tokens, and gets the same answer the same way.

A named query is a [`SparqlTool`](/ns/agent#SparqlTool), so it carries its [`queryText`](/ns/agent#queryText) and the endpoint it runs over ([`overEndpoint`](/ns/agent#overEndpoint)), the same terms an [example query](/docs/example-query/) uses. What it adds:

- **It is stored by the server and run by the server:** `runBy` is always [`Server`](/ns/agent#Server), and `NamedQueryShape` requires it.
- **It is addressed by a hash of its behaviour.** Change the query and you have a new resource; [`revisionOf`](/ns/agent#revisionOf) links it to the one it replaces. A link to a named query always means the same query.
- **[`result`](/ns/agent#result) names the resource that runs it.** A client requests it, with the tool's parameters, and reads the result.

```turtle
@prefix hydrai: <https://hydrai.org/ns/agent#> .
@prefix xsd:    <http://www.w3.org/2001/XMLSchema#> .

</queries/9f3c…> a hydrai:NamedQuery ;
    hydrai:intent      "Sales this week, by region" ;
    hydrai:creator     </agents/analyst> ;
    hydrai:runBy       hydrai:Server ;
    hydrai:queryText   "SELECT ?region (SUM(?amount) AS ?total) WHERE { … } GROUP BY ?region" ;
    hydrai:overEndpoint </sparql> ;
    hydrai:result      </queries/9f3c…/result> ;
    hydrai:theme       hydrai:report ;
    hydrai:revisionOf  </queries/41aa…> ;
    hydrai:cachePolicy [ a hydrai:CachePolicy ;
        hydrai:cacheScope hydrai:PrivateCache ;
        hydrai:maxAge     "PT5M"^^xsd:duration ] .
```

## The stored text is never trusted

Storing a query does not make it safe. Anyone allowed to publish a named query can write one that reads more than its caller should see, or that reaches out through `SERVICE` federation. So a server runs every named query **under the caller's authority**, through the same execution containment as an ad-hoc query. A named query is a convenience, never a privilege: it can return only what the caller could have asked for directly.

`NamedQueryShape` checks the coarse structure (a read verb, no obvious mutation keyword, `runBy Server`), as `ExampleQueryShape` does. Like that shape, it is defence in depth; execution containment is the wall. See the [safety posture](/docs/safety/).

## The definitions

{{ termCard(vocab.byLocal.NamedQuery, 3) }}
{{ termCard(vocab.byLocal.revisionOf, 3) }}

{{ shapeCard(vocab.byLocal.NamedQueryShape, 3) }}

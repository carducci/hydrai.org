---
layout: doc.njk
title: Run-time values
description: A hydrAI RunTimeValue is an IRI a server resolves when it serves a request, such as today. A parameter's default may be one, and a client leaves that parameter unset.
---
{% from "termref.njk" import termCard %}

# Run-time values

<p class="lede">"Sales this week" means a different week every Monday. A run-time value lets a tool say so: a parameter whose default is resolved by the server when the request is served, not by the agent when it writes the request.</p>

## What they are for

A [tool](/docs/tools/)'s parameters say what type of value each takes ([`valueType`](/ns/agent#valueType): an XSD datatype, or `rdfs:Resource` for an IRI) and may give a [`default`](/ns/agent#default). A default can be a literal, or it can be a [`RunTimeValue`](/ns/agent#RunTimeValue): an IRI that names a value the server resolves as it serves the request, such as a date or an instant.

```turtle
[] hydra:variable "from" ;
   hydra:property schema:startDate ;
   hydrai:valueType xsd:date ;
   hydrai:default   ex:startOfWeek .

ex:startOfWeek a hydrai:RunTimeValue ;
   rdfs:comment "Monday of the current week, in the API's time zone." .
```

## The rule for clients

**A client never invents a value for a parameter whose default is a `RunTimeValue`; it leaves the parameter unset.** If the agent asks for this week's sales and the client fills `from` with the date the model believes it is, the tool now depends on the model's sense of time and on the client's time zone, and the same request means different things from different clients. Left unset, it means what the server says it means, every time. The reference client's `search_collection` does exactly this.

## HydrAI declares none

hydrAI defines the mechanism and no instances. What "today" means, and in whose time zone, belongs to the API, so each API declares its own run-time values and says in each one's comment what it resolves to.

## The definitions

{{ termCard(vocab.byLocal.RunTimeValue, 3) }}
{{ termCard(vocab.byLocal.valueType, 3) }}
{{ termCard(vocab.byLocal.default, 3) }}

---
layout: doc.njk
title: Toolboxes and categories
description: A hydrAI Toolbox is a catalogue of tools, found from an API's entry point and typed as a Hydra collection too. Categories say what a tool is for, from a shared seed scheme.
---
{% from "termref.njk" import termCard, shapeCard %}

# Toolboxes and categories

<p class="lede">A toolbox holds tools. It is linked data like everything else on the API, so an agent finds a tool by walking toolboxes, by category, or by asking the graph. The toolbox is a knowledge graph.</p>

## Toolboxes

A [`Toolbox`](/ns/agent#Toolbox) holds [tools](/docs/tools/), and other toolboxes, through [`tool`](/ns/agent#tool). An API names its root toolbox from its entry point with [`toolbox`](/ns/agent#toolbox), so an agent that has the entry point has the tools.

DCAT 3 defines a catalogue as "a curated collection of metadata about resources," and a toolbox is one whose resources are all tools: `Toolbox` is a subclass of `dcat:Catalog`, and `tool` a subproperty of `dcat:service` ("a site or end-point that is listed in the catalog").

hydrAI never says anything about Hydra's terms, so `Toolbox` is not declared a `hydra:Collection`. A server types its toolbox with both, and a plain Hydra client pages through it like any collection:

```json
{
  "@id": "/toolbox",
  "@type": ["hydrai:Toolbox", "hydra:Collection"],
  "hydra:member": [ { "@id": "/queries/9f3c…" }, { "@id": "/toolbox/reports" } ]
}
```

### Curated and derived

Some toolboxes are kept by hand: an agent publishes a tool into one. Others are computed: every tool that applies to contacts, every tool this caller may run. Both are a `Toolbox`. What tells them apart is what the server lets you do with each, said the Hydra way, by the operations it advertises: a curated toolbox advertises a `POST` that adds a tool; a derived one advertises none.

### Knowing where a link leads

A toolbox can be the result of a search. A [`SearchTool`](/ns/agent#SearchTool) says with [`resultClass`](/ns/agent#resultClass) what following it yields, so an agent reading a search tool whose `resultClass` is `Toolbox` knows, before it follows the link, that it leads to more tools.

### Tools on the things they apply to

[`affordance`](/ns/agent#affordance) links a class or a collection to the tools that apply to it, or to a toolbox of them; [`appliesTo`](/ns/agent#appliesTo) says the same from the tool's side. An API's documentation is the same for every caller, so rather than list one caller's tools there, it links a derived toolbox, and the server works out each caller's tools when it is followed.

```turtle
</contacts> hydrai:affordance </toolbox?appliesTo=/contacts> .
</queries/9f3c…> hydrai:appliesTo </contacts> .
```

## Categories

A class says how a tool is called; a [`Category`](/ns/agent#Category) says what it is for, and so how an agent finds it. A tool names its categories with [`theme`](/ns/agent#theme), DCAT's "main category of the resource."

hydrAI seeds one [`CategoryScheme`](/ns/agent#CategoryScheme), [`purposes`](/ns/agent#purposes), with four categories:

| Category | A tool that |
|---|---|
| [`report`](/ns/agent#report) | summarizes data for a person to read |
| [`briefing`](/ns/agent#briefing) | gathers what someone needs to know before acting |
| [`lookup`](/ns/agent#lookup) | finds a particular resource, or a fact about one |
| [`export`](/ns/agent#export) | yields data in bulk, for another system |

Without a shared seed, every API's "report" is its own island. An API declares its own categories in its own scheme ([`inScheme`](/ns/agent#inScheme)) and links each to the seed with [`broader`](/ns/agent#broader). An agent looking for reports across APIs asks for tools themed `report` or anything narrower, and finds them all:

```turtle
ex:weeklySales a hydrai:Category ;
    hydrai:inScheme ex:salesCategories ;
    hydrai:broader  hydrai:report .
```

```sparql
SELECT ?tool WHERE { ?tool hydrai:theme/hydrai:broader* hydrai:report }
```

These are the SKOS ideas under hydrAI's names: `Category` is equivalent to `skos:Concept`, `CategoryScheme` to `skos:ConceptScheme`, and `broader`, `inScheme` and `theme` to `skos:broader`, `skos:inScheme` and `dcat:theme`. A client that knows SKOS and DCAT reads hydrAI's categories without learning anything new.

## The definitions

{{ termCard(vocab.byLocal.Toolbox, 3) }}
{{ termCard(vocab.byLocal.tool, 3) }}
{{ termCard(vocab.byLocal.toolbox, 3) }}
{{ termCard(vocab.byLocal.affordance, 3) }}
{{ termCard(vocab.byLocal.appliesTo, 3) }}
{{ termCard(vocab.byLocal.Category, 3) }}
{{ termCard(vocab.byLocal.CategoryScheme, 3) }}
{{ termCard(vocab.byLocal.broader, 3) }}
{{ termCard(vocab.byLocal.inScheme, 3) }}
{{ termCard(vocab.byLocal.theme, 3) }}
{{ termCard(vocab.byLocal.purposes, 3) }}
{{ termCard(vocab.byLocal.report, 3) }}
{{ termCard(vocab.byLocal.briefing, 3) }}
{{ termCard(vocab.byLocal.lookup, 3) }}
{{ termCard(vocab.byLocal.export, 3) }}

{{ shapeCard(vocab.byLocal.ToolboxShape, 3) }}

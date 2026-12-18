# Explore: hydrai-tool-vocabulary

## Intent

Written by Pax; Michael confirms it by merging the spec PR.

- **What Michael is after.** A general notion of a tool in hydrAI, with `NamedQuery` the first
  kind: "We can begin to offer far more to agents than just rest resources, really differentiating
  the vocab", and "the toolbox becomes a knowledge graph". Agents define their own tools, to save
  tokens and make workflows deterministic and portable; reports and briefings are examples only.
  Discoverability: "build webs, not silos". HydrAI as "one opinionated curated vocabulary rather
  than 20 ontologies", reminted in the spirit of schema.org while clients learn from the twenty.
  `Tool` under `dcat:DataService` "as long as that's all tools". Cache directives and the idea of a
  template in the vocabulary. `runBy` server or client, for "my whole code-on-demand daydream".
- **What he rejected.** Template properties now (ikigai's territory); a per-tool MCP tool ("the new
  resources just become available to the agent"); temporal instances in hydrAI (Mago's).
- **What he'd hate to see.** Mago-specific terms in hydrAI; an `ExampleQuery` decision forced
  before the GitHub Discussion settles it.
- **What decided things.** Sletten's *Named Query* (ROA Patterns for Webs of Data, 1.5); gonk's
  scripts; DCAT, SKOS, Dublin Core and PROV; hydrAI's PURITY and the extract-don't-invent rule.

## The session

The epic's session, in carducci/MagoTech: `openspec/epics/named-queries/explore.md` and
`explore-transcript.md` (this change's framing is under the marker `explore: epic named-queries`).

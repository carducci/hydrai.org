# Read a SPARQL answer as JSON-LD, and show its next page

## Why

A Mago user reported that SPARQL results through the Mago MCP connector are "just the first 50 rows"
(2026-12-28). He is right about what he sees: `renderRows` lists 50, says how many it left out, and
offers no way to them. It also says "the data is held here", which is false for a query an endpoint
answered: the client reads the rows and drops them.

Michael, 2026-12-28: "the MCP server should natively read json-ld. Also, if sparql resultset has
json-ld, then it can offer a next query in the body rather than a header." Mago's two stories
(carducci/MagoTech, `page-stored-query-results` and `sparql-json-ld-results`) serve that. This client
reads it, and is the reference consumer that lets hydrAI document the pattern.

## What Changes

- The `sparql` tool asks an endpoint for JSON-LD first and SPARQL results JSON second, and reads
  whichever comes back.
- A result set with a `hydra:next` says there is a next page and how to get it: an IRI to `follow`, or
  a query to send with `sparql` exactly as given.
- When the client itself cuts rows, the message says which rows are listed and how to reach the rest,
  and no longer claims to hold them.
- `hydrai:overEndpoint` is defined as the endpoint a query runs against, not only an example query, and
  the site documents a next page given as a query.

## Non-goals

- Fetching further pages without being asked. Rows reach the model a page at a time.
- Changing the 50-row budget.
- Writing the next query in the client when a server offers none.

## Resource map

Not needed: `examples/hydra-client` has no design class. The seam is the server's: a next page is
something it describes, and the client copies it.

## Impact

- Artifacts: `examples/hydra-client/src/`, `examples/hydra-client/test/`,
  `examples/hydra-client/README.md`, `vocab/agent.ttl`, `site/docs/`.
- Systems: mago-mcp picks it up when its `hydrai-cloud` pin moves (`sparql-reads-json-ld`). Against
  Mago as it is today nothing breaks: it answers this `Accept` with SPARQL results JSON.
- People: none.

## Variances

None.

## Out of scope

- Mago serving any of this, and the mago-mcp pin.

## Before it starts

Nothing.

## QA and release

No QA lane: the proof is `npm test` and `npm run build`. Michael merges the reviewed pull request into
`main`; the behaviour is seen on QA through mago-mcp.

## Builds on

None. It runs in parallel with the MagoTech stories; the fixtures here are the documents their designs
fix.

# Read a query's result set as RDF, and accept a reprinted query in a write's echo

## Why

`mago#1879`, from Michael's SPARQL re-QA through the Mago MCP connector (2026-12-24 ~20:45Z,
`mago#1756`). ChatGPT published a named query, saw it persisted and rediscovered it. Then it failed
the last step, reading the query's result through the generic controls. Two client defects stood in
the way:

1. **A result set reads "Nothing is held".** Mago's named-query result answered SELECT in SPARQL's
   results format, which is not RDF, so `follow` and `get_resource` stored nothing and said so
   without naming what came back. Michael's direction, 2026-12-24: "Everything on the mago API is
   RDF. Plain json really has no place in this world. JSON-LD at a minimum, right?", and "even
   requests to the API for application/json give `@id` and `@context` and `@type`, the client can
   just treat these as house syntax and ignore the rest if they desire. That's probably what we
   should follow with." So Mago now serves the result as an RDF result set in the W3C result-set
   vocabulary (`rs:`, carducci/MagoTech, `mago#1879`'s MagoTech item). This client reads it already,
   as quads; what it lacks is showing those quads as the table they are, in order, and naming the
   type when a body holds no RDF.
2. **A false "did not persist" after a 201.** Mago stores a named query's `hydrai:queryText` as its
   SPARQL checker reprints it (the tool's IRI is a hash of that text), and the client compares the
   sent and echoed text character for character.

## What Changes

- `follow` and `get_resource` on a resource typed `rs:ResultSet` show it as a table: its
  `rs:resultVariable`s as columns, one row per `rs:solution` in `rs:index` order (input order where
  there is none), each cell the `rs:value` of the `rs:binding` for that variable, empty where it is
  unbound; an `rs:boolean` as `true` or `false`. Rows beyond the client's row budget are cut, and
  the cut is said, as the `sparql` tool says it.
- A 2xx whose body yields no quads names the content type it got, instead of "Nothing is held".
- The write check compares `hydrai:queryText` by parsed query: the same query reprinted passes; a
  different query, or a field missing from the echo, fails as today.

## Non-goals

- Reading SPARQL's own results formats in `follow` or `get_resource`. They are not RDF; the
  `sparql` tool reads them from a SPARQL endpoint, as now.
- Loosening the write check for any other predicate, or trusting a 201 in place of the echo.
- New `agent#` terms: the W3C result-set vocabulary is used as it is.

## Resource map

Not needed: `examples/hydra-client` has no design class. The seam is Mago's: a result set is a
resource like any other, in the house syntax.

## Impact

- Artifacts: `examples/hydra-client/src/`, `examples/hydra-client/test/`,
  `examples/hydra-client/README.md`.
- Systems: mago-mcp picks it up when its `hydrai-cloud` pin moves to the merge.
- People: none.

## Variances

None.

## Out of scope

- Mago serving the result set as JSON-LD: carducci/MagoTech, `mago#1879`'s MagoTech item, on
  `feature/mago-sparql`.
- The mago-mcp pin bump, the missing `sparql` tool on the QA build, and the rate-limit failures.

## Before it starts

Nothing.

## QA and release

No QA lane: the proof is `npm test` and `npm run build`. When the story's pull request is reviewed
clean, Pax walks Michael through it and Michael merges it into `main`; mago-mcp then moves its pin,
and Michael's re-QA runs on `app-mago-mcp-qa`.

## Builds on

None. It runs in parallel with the MagoTech item; neither needs the other's code.

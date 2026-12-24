# Design

## Context

Read at `ee3c210` (`main`, 2026-12-24):

- `examples/hydra-client/src/execute/dispatch.ts`: `renderResource(iri)` renders the quads held about
  an IRI and answers `Nothing is held about <iri>.` when there are none (line 333). A response body
  is read as quads by its content type (`src/rdf/ingest.ts`, `serialisationOf`: JSON-LD, Turtle,
  N-Quads). The HTTP client asks `application/ld+json, application/json;q=0.9`
  (`src/http/client.ts`).
- `render-nested-blank-nodes` (merged) renders a subject's blank nodes, each once.
- `src/query/results.ts` renders rows for the `sparql` tool (`renderRows`), with its truncation.
- `src/execute/payload.ts`: `verifyEchoGraph` checks written ⊆ echoed by predicate and value, with
  `sameValue` (exact, numeric or temporal equality). `src/query/parse.ts` parses with `sparqljs`.
- Mago (carducci/MagoTech, `feature/mago-sparql`): a named query's stored `queryText` is the gate's
  printed text, and its IRI is the hash of it (`NamedQueryController`, `NamedQueryHash.Of(printed…)`).
  The gate bounds rows on the answer; it does not add a `LIMIT` to the printed text.
- The W3C result-set vocabulary, `http://www.w3.org/2001/sw/DataAccess/tests/result-set#`
  (checked 2026-12-24): classes `ResultSet`, `ResultSolution`, `ResultBinding`; properties
  `resultVariable`, `solution`, `binding`, `variable`, `value`, `index`, `boolean`, `size`.

## Decisions

### D1. A result set is RDF, shown as a table (Michael, 2026-12-24)

Mago serves the result as JSON-LD in the `rs:` vocabulary, the house syntax for every resource. The
client ingests it like any document. `renderResource` checks the subject's type: for `rs:ResultSet`
it renders a table through `renderRows`, columns from `rs:resultVariable` (in document order), rows
from `rs:solution` sorted by `rs:index`, cells from each solution's `rs:binding`
(`rs:variable` → `rs:value`, an IRI shown as one, a literal by its lexical form). `rs:boolean`
renders as `true` or `false`. The result set's other statements (its hydra and hydrai affordances,
which Mago sends with `application/ld+json` and leaves out of `application/json`: Michael,
2026-12-24, "application/ld+json includes hydra/hydrai affordances. That's the only distinction")
render after the table as they do on any resource. Everything else renders as today.

*Alternative rejected:* reading `application/sparql-results+json` in `follow` and `get_resource`
(Pax's first proposal). Michael: "Plain json really has no place in this world."

*Alternative rejected:* leaving the result set to the generic blank-node rendering. It lists the
solutions in no fixed order, which loses `ORDER BY`.

*Alternative rejected:* new `agent#` terms for rows. The W3C terms exist and say exactly this.

### D2. An empty read names what it got

When a 2xx body yields no quads, the result says which content type came back and that it holds no
RDF this client reads, instead of `Nothing is held`. The text is fixed in a test.

### D3. A query is compared by what it means

In `verifyEchoGraph`, for the predicate `hydrai:queryText` only, two values are the same when both
parse (`sparqljs`) and their parsed forms are equal once `prefixes` and `base` are removed (the
parser already expands prefixed names to full IRIs). Either failing to parse falls back to exact
comparison. Every other predicate keeps `sameValue`.

*Alternative rejected:* accepting any differing echo when the 201 names the resource. It loosens
the check for every field, and the check exists because a serialiser has dropped fields on write.

*Known limit:* a reprint that changes the parsed structure (renamed variables, reordered patterns)
still fails. The tests pin the reprintings known (whitespace, keyword case, prefixed names written as
full IRIs, `a` for `rdf:type`, a final `.`); the real printer is proven in Michael's QA.

## Checks that hold each requirement

- A test over a JSON-LD fixture of an `rs:ResultSet` (two variables, three solutions given out of
  `rs:index` order, one unbound cell): `get_resource` renders the columns and the rows in index order;
  a second fixture with `rs:boolean true`.
- A test that a 200 with `text/csv` names `text/csv`.
- Tests of `verifyEchoGraph` with `hydrai:queryText`: each known reprinting passes; a changed
  predicate or literal fails; a missing `hydrai:queryText` fails; an unparseable pair compares
  exactly; a non-query predicate with differing whitespace still fails.

## Open

None.

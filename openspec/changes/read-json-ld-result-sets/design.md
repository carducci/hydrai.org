# Design

## Context

Read at `cf6318e` (`main`, 2026-12-28):

- `src/query/remote.ts` POSTs the query with `Accept: application/sparql-results+json` and reads the body
  with `JSON.parse`.
- `src/query/results.ts`: `renderRows` lists `DEFAULT_ROW_DISCLOSURE` (50) rows and ends with "…and N more
  rows, not listed … the data is held here".
- `src/execute/dispatch.ts`: `renderResultSet` turns an `rs:ResultSet`'s quads into rows for `renderRows`.
  The result set's other statements follow the table, so a `hydra:next` IRI already prints, as `next: …`,
  with nothing to say it is the rest of the rows.
- `src/render/affordances.ts` reads pagination from `hydra:view` only.
- `vocab/agent.ttl`: `queryText` and `overEndpoint` have no domain. `overEndpoint`'s comment reads "The
  endpoint an example query runs against", though `SparqlTool`s use it too.

## Decisions

### D1. Ask for JSON-LD, take SPARQL results JSON

The `Accept` is `application/ld+json, application/sparql-results+json;q=0.9`. The response's content type
decides the reader. JSON-LD is parsed through the client's own ingest (`src/rdf/ingest.ts`) into a graph
of its own, never the session's store: rows are an answer, not resources, and the store has no use for
them. Its rows come out by the same code `renderResultSet` uses, moved where both can call it. A 200 that
is neither, or holds no `rs:ResultSet`, is the failure it is today, naming the content type.

*Alternative rejected:* asking for JSON-LD only. Standard endpoints do not serve it for a `SELECT`, and this
client is generic.

### D2. A next page is shown as what it is

`QueryRows` gains `next`: `{ iri }` or `{ query, endpoint }`, from the result set's `hydra:next`. After the
table:

- an IRI, on the session's origin after the usual rebasing: `More rows follow. Next page: <…> — read it with follow.`
- a node with `hydrai:queryText`: `More rows follow. For the next page, send this query to sparql exactly as it
  is:` and the text in a fenced block, unshortened.
- any other shape: `More rows follow, but the server describes no way to them that this client reads.`

The `next` statement is not also printed as a data line. A query whose `hydrai:overEndpoint` is absent or is
not the session's endpoint is shown as the third case, naming the endpoint: `sparql` sends only to the
session's.

A next query is a server-provided value, so it is untrusted (`site/docs/safety.md`). The client never sends
it by itself; when the model does, it passes the same term gate and update refusal as any query.

*Alternative rejected:* a handle the model passes to `follow` for a query it cannot see. It hides what will
run, and a lost session loses the page.

### D3. The client's own cut tells the truth

When more rows are held than the budget lists, the header reads `Rows 1–50 of 60.` and the ending says: for a
figure over all of them ask for an aggregate; for the rows themselves, send the query again with an
`ORDER BY`, a `LIMIT` of at most 50 and an `OFFSET`. "The data is held here" goes. This is advice, not an
affordance, and it is worded as advice. When the result also has a `next`, the cut comes first, since the
next page would skip the rows not listed.

If the API declares an operation that takes a `hydrai:NamedQuery`, one more sentence says that publishing the
query gives its result pages to follow. The check is over the capability model, so an API without one never
sees the sentence.

### D4. `overEndpoint` means any query's endpoint

Its comment becomes "The endpoint a query runs against." No IRI, type or shape changes, and every existing use
keeps its meaning. `site/docs/named-query.md` gains "A next page", with both forms (an IRI for a stored query's
result, a `queryText` with its `overEndpoint` for an ad hoc one) and why the second has no IRI: query text in a
URL ends up in logs. `agent.ttl` stays pure: it names no Hydra IRI, so the pattern with `hydra:next` lives in
the docs only.

## Checks that hold each requirement

- Tests over a stub endpoint answering each content type, and one that is neither; the sent `Accept` is pinned.
- Fixtures: an `rs:ResultSet` of 50 rows with an IRI next, one with a query next, one with a foreign
  `overEndpoint`, one with an empty `hydra:next` node.
- A test that the shown query is character for character the document's, line breaks included.
- A test that rows of a JSON-LD answer leave the session store's quad count unchanged.
- A test that no rendered text says "held here", and that the publish sentence appears only for a fixture API
  that declares the operation.
- `vocab/vocab.test.mjs` and `site`'s tests for the comment and the page.

## Open

None.

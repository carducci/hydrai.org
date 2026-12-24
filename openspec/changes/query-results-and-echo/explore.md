# Explore: query-results-and-echo

## Intent

Written by Pax; Michael confirms it by merging the spec PR.

- **What Michael is after:** the last step of the named-query lifecycle working through a generic
  client: an assistant publishes a query, then reads its result with `follow` or `get_resource`, and
  a 201 reads as a 201.
- **What he decided, 2026-12-24:** the result is RDF, like everything on Mago's API. "Everything on
  the mago API is RDF. Plain json really has no place in this world. JSON-LD at a minimum, right?"
  and "even requests to the API for application/json give `@id` and `@context` and `@type`, the
  client can just treat these as house syntax and ignore the rest if they desire." So Mago serves the
  result set in the W3C result-set vocabulary as JSON-LD (a MagoTech item), and this change teaches
  the client to show that as a table, not to read SPARQL's JSON results format.
- **What he'd hate to see:** plain JSON on the API, a client special-casing a non-RDF format to work
  around the server, and a write check loosened for every field to excuse one.
- **What decided things:** the house syntax; the W3C `rs:` terms over new `agent#` terms; the write
  check exists because a serialiser has dropped fields, so only `hydrai:queryText` is compared by
  meaning.

## Transcript


Michael's words are verbatim; Pax's replies are its text, without tool output.

**Pax** (2026-12-24 21:01Z):

Michael, your monitoring thread passed on your "yes" to planning the HydraClient fixes from your 20:45Z SPARQL re-QA, so this is that session (mago#1879). The proposal is one hydrai.org change with two fixes, built as one story by the builder. You merge its spec PR, and with no QA lane I walk you through it. After that, mago-mcp needs its HydraClient pin moved, and the SPARQL supervisor handles that.

**Fix 1: a named query's result reads "Nothing is held."**
- **Cause:** when you fetch a named query's result URL, Mago runs the query and answers in SPARQL's own results format (JSON rows and columns), whatever format the client asks for. That's by design: named-queries D6 says it answers the same way `/Api/Sparql` does.
- HydraClient's `follow` and `get_resource` only understand RDF. That body gives them nothing to store, so they say "Nothing is held" without saying what came back.
- **Proposed:**
  - When a successful response is SPARQL results JSON, `follow` and `get_resource` show its rows (an ASK shows true or false). They reuse the parser and table rendering HydraClient's `sparql` tool already has, including its truncation. Rows aren't stored in the graph, because they aren't RDF.
  - Any other format they can't read after a success says "got <type>, which this client can't read" instead of "Nothing is held".
  - The client also lists the SPARQL results format in what it asks for, ranked below RDF, so a server that does honour the request still sends RDF first.
- **Rejected:** Mago serving the result as RDF. That would reverse its D6, and `/Api/Sparql` would still need this fix.

**Fix 2: a false "did not persist" after a 201.**
- **Cause:** Mago stores the query text as its own SPARQL checker reprinted it, and the query's id is a hash of that text. HydraClient compares the text you sent with the text that came back character by character, so any reprinting reads as a failed write.
- **Checked:** the reprinting changes only the form: spacing, prefixes written out as full addresses, keyword case. It adds no row limit to the stored text; the row limit is checked on the answer.
- **Proposed:** for `hydrai:queryText` only, read both texts as queries and compare what they mean. Same meaning passes; a different query, or a missing field, still fails as today.
- **Rejected:** treating a 201 as proof that every field was saved. That loosens the check for every field, not just queries.
- **The limit:** this compares the parsed query exactly. If Mago's reprinting ever changed the query's structure (renamed variables, reordered patterns), it would still be reported as a mismatch. The fake responses in the builder's tests can't prove what Mago really prints, so your QA settles that, on ChatGPT's "QA: Active lead recorded fees" query, which is still on mago-qa.

**Story:** base `main`, depends on nothing, nothing needed from you before it starts. It runs in parallel with mago#1878 (the toolbox POST in MagoTech) and with getting PR 138 back onto the QA build.
**Out of scope:** the rate-limit and connection failures (those go to options), and the missing `sparql` tool, which is the QA-record problem, not code.

Shall I write `query-results-and-echo` as laid out, or do you want to change something?

**Michael** (2026-12-24 21:05Z):

Everything on the mago API is RDF. Plain json really has no place in this world. JSON-LD at a minimum, right?

**Pax** (2026-12-24 21:05Z):

You're right, and it changes where fix 1 lives. A named query's result is a resource on Mago's API, so it should answer in RDF like every other resource. Teaching the client to read plain JSON would just paper over that.

`/Api/Sparql` is a different case. It's a standard SPARQL Protocol endpoint, and for a SELECT that protocol's formats are the results formats, not RDF. HydraClient's `sparql` tool already reads those, so I'd leave it alone. The named query's result is the resource you reach by `follow` and `get_resource`, and that's the one that should be RDF.

**How a table of rows becomes RDF.** A W3C vocabulary already does this, so nothing needs inventing: the result-set vocabulary from the SPARQL test suite (`rs:`). A result is an `rs:ResultSet` listing its `rs:resultVariable`s. Each row is an `rs:solution` with an `rs:index`, which keeps ORDER BY, and `rs:binding`s of `rs:variable` and `rs:value`. An ASK answer is `rs:boolean`. I'll check the exact terms against the W3C file before writing the spec.

**What I'd propose instead:**
- **MagoTech (new, on `feature/mago-sparql`):** the named-query result answers `Accept: application/ld+json` with that result as JSON-LD (a CONSTRUCT already comes back as RDF). It still answers SPARQL results JSON to a client that asks for it. This reverses named-queries D6 for this resource only. It's a small MagoTech change with its own spec delta, run in the Windows queue beside mago#1878.
- **hydrai.org (smaller than before):**
  1. The echo fix, unchanged.
  2. `follow` and `get_resource` show an `rs:ResultSet` as a table in `rs:index` order. Shown as a plain graph, it would list its rows in no particular order.
  3. A success that holds no RDF names the format it got, instead of "Nothing is held".
  - The client no longer learns to read the SPARQL results format.
- **Order:** the two changes don't depend on each other, so they run in parallel. Your re-QA needs both.

**Rejected:**
- New `hydrai:` terms for rows: the W3C terms already exist.
- Restricting named queries to CONSTRUCT: totals and counts are SELECTs.

Is that the shape: an `rs:ResultSet` in JSON-LD from Mago, and the hydrai.org change cut down to the echo fix, the table and naming the format?

**Michael** (2026-12-24 21:06Z):

even requests to the API for application/json give `@id` and `@context` and `@type`, the client can just treat these as house syntax and ignore the rest if they desire. That's probably what we should follow with.

**Pax** (2026-12-24 21:06Z):

Agreed: the named-query result answers in the house syntax. That's an `rs:ResultSet` as JSON-LD, with `@context`, `@id` and `@type`, whether the client asks for `application/ld+json` or plain `application/json`, and a client is free to ignore everything beyond that.

I'm writing it now. A client that names a SPARQL results format still gets it, since that's an explicit standard request; that's my call, and you can veto it on the spec PR. `/Api/Sparql` keeps the SPARQL Protocol. First I'm checking how the in-flight MagoTech fixes on `feature/mago-sparql` were filed, so the Mago half follows the same path.

**Pax** (2026-12-24 21:09Z):

I've written up and filed the plan for mago#1879 the way you set it: the named query's result is RDF in the house syntax, so the client doesn't learn plain JSON. Nothing is built yet.

**MagoTech fix, mago#1882** (on `feature/mago-sparql`, in the Windows queue now):
- `/Result` answers JSON-LD in the W3C result-set vocabulary: an `rs:ResultSet` with `@context`, `@id` and `@type`. That holds whether the client asks for `ld+json`, `json`, anything, or nothing.
- Rows come back in order through `rs:index`, and an ASK comes back as `rs:boolean`.
- A client that names a SPARQL results format still gets it. That was my call; veto it if you'd rather drop it.
- It also amends named-queries D6 and its spec in the change folder, quoting you.

**hydrai.org story, mago#1881:** [spec PR 12](https://github.com/carducci/hydrai.org/pull/12), `query-results-and-echo`.
- `follow` and `get_resource` show an `rs:ResultSet` as a table, in `rs:index` order.
- A successful response with no RDF names its format instead of "Nothing is held".
- The write check compares `hydrai:queryText` by meaning, so a query Mago reprints reads as saved. Every other field is checked as before.
- The story stays deferred until you merge PR 12 and release it. When its own pull request is ready, I'll walk you through it before you merge, since hydrai.org has no QA lane.
- I validated the spec with `openspec`; I didn't check whether PR 12's CI has finished.

**Ledger:** both sit under feature mago#1880, in the named-queries epic (mago#1764). Dax has a "For Dax:" comment on mago#1879, and its `agenda:pax` is cleared. I've told your monitoring thread.

**Not verified:** how Mago really reprints a query. The builder's tests cover the reprintings we know about; your QA on ChatGPT's "QA: Active lead recorded fees" query settles it.

**Still needed before your re-QA:**
- mago#1881 merged.
- mago-mcp moving its HydraClient pin to that merge (supervisor `local_72e5b2b5` picks that up).
- mago#1882 and mago#1878 done.
- PR 138 back on the QA build.

Have you merged hydrai.org PR 12, and shall I release mago#1881, or not yet?

**Michael** (2026-12-24 21:09Z):

application/ld+json includes hydra/hydrai affordances. That's the only distinction

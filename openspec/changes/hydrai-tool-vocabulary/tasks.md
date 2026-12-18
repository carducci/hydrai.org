Every task is agent work on one branch. Proofs: `npm test` and `npm run build` (what CI runs).
Read `vocab/vocab.test.mjs`, `vocab/lib.mjs` and `site/docs/safety.md` first.

## 1. The vocabulary

- [x] 1.1 A test listing every 0.2 term of the proposal, beside the 0.1 test; it fails first.
  (TDD — design D1 to D8)
- [x] 1.2 The tools of design D1 and D8 in `vocab/agent.ttl`, each with a label, a comment and its
  axioms; `owl:versionInfo` 0.2. (TDD — design D1, D8)
- [x] 1.3 Toolboxes, categories and the seed scheme of design D4 and D5. (TDD — design D4, D5)
- [x] 1.4 Parameters, run-time values and cache policy of design D6 and D7. (TDD — design D6, D7)
- [x] 1.5 Revise PURITY per design D3: no `hydra:` or `core#` IRI in `agent#`; an equivalence
  axiom only with an `agent#` subject and an object outside hydrAI and Hydra; the two failing cases
  of the spec first. A test over D3's mapping table; completeness passes. (TDD — design D3)
- [x] 1.6 Shapes: `ToolShape` (intent at most 140), `NamedQueryShape` (queryText required, runBy
  `Server`), `ToolboxShape`, `CachePolicyShape`; a test of a good and a bad instance.
  (TDD — design D1, D4, D7)
  Michael's decision, 2026-12-18 (QA walkthrough of PR 6): `NamedQueryShape` carries no regex on
  `queryText` (no read-form `sh:pattern`, no `sh:not` keyword denylist); only its datatype and
  count. Whether a named query is a read is decided by the publishing server, which SHALL parse the
  text with a SPARQL 1.1 parser and refuse it unless it parses as a query, and SHOULD run it once
  before storing it; `agent.ttl`'s `NamedQuery` and `site/docs/named-query.md` say so. This departs
  from the read-verb pattern the build first gave the shape, after `ExampleQueryShape`.

## 2. The site

- [x] 2.1 Doc pages: tools (the tree, `runBy`, the modelling rule, the room for plans, client-run
  code and RPC, the cousins of design D3), named query, toolboxes and categories, run-time values,
  cache policy; each in the docs navigation and built from `agent.ttl` by the term macros.
  (documentation — design D1 to D8)
- [x] 2.2 The example-query page's convention (design D9); `opinions.md`: example queries teach,
  tools serve; `vocabulary.md` lists 0.2. (documentation — design D9)
- [x] 2.3 `site/style.test.mjs` per design D11, wired into `npm test`; it fails first on the existing
  pages. (TDD — design D11)
- [x] 2.4 The intent, per design D11's table: the landing page, the vision, the opinions, getting
  started, the MCP page and both READMEs say what hydrAI is now for. Read `STYLE.md` before writing,
  and the style test passes after. (documentation — design D11)

## 3. The client

- [x] 3.1 The `sparql` control's description and the orchestration prompt per design D10; a test
  pinning the lines. (TDD — design D10)
- [x] 3.2 Read `search_collection`'s filling of template variables; a Vitest case that a parameter
  with a `RunTimeValue` default is left unset; fix it if it fails. (TDD — design D6)

## 4. Verify

- [x] 4.1 `npm test` passes; quote the summary lines of both suites.
- [x] 4.2 `npm run build` passes, and the built site serves the new pages and `ns/agent` with the
  0.2 terms; quote the built page list.
- [x] 4.3 For each row of design's Enforcement table, the fault was introduced in a scratch commit,
  the named sensor failed, and the commit was dropped; quote each failing test's name.
- [x] 4.4 `openspec validate hydrai-tool-vocabulary --strict` passes.

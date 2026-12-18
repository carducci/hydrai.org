# Verification: hydrai-tool-vocabulary

Run 2026-12-17 on branch `story/hydrai-tool-vocabulary`.

## 4.1 `npm test`

`npm test` now runs three suites: the vocabulary tests, the style check (new, task 2.3), and the
client's Vitest suite.

```
> node --test vocab/vocab.test.mjs
ℹ tests 45
ℹ pass 45
ℹ fail 0
> node --test site/style.test.mjs
ℹ tests 5
ℹ pass 5
ℹ fail 0
 Test Files  24 passed | 4 skipped (28)
      Tests  377 passed | 27 skipped (404)
```

## 4.2 `npm run build`

Run through the builder's script (`build-hydrai.sh`: `npm test && npm run build`), which passed:

```
  ns/agent: 432 triples → agent.ttl, agent.jsonld
  ns/core: 74 triples → core.ttl, core.jsonld
vocabulary (machine representations) built → vocab/dist/ns/
[11ty] Writing ./_site/404.html from ./site/404.html (njk)
[11ty] Writing ./_site/index.html from ./site/index.njk
[11ty] Writing ./_site/ns/agent/index.html from ./site/ns/agent.njk
[11ty] Writing ./_site/ns/core/index.html from ./site/ns/core.njk
[11ty] Writing ./_site/docs/cache-policy/index.html from ./site/docs/cache-policy.md (njk)
[11ty] Writing ./_site/docs/example-query/index.html from ./site/docs/example-query.md (njk)
[11ty] Writing ./_site/docs/getting-started/index.html from ./site/docs/getting-started.md (njk)
[11ty] Writing ./_site/docs/greeting/index.html from ./site/docs/greeting.md (njk)
[11ty] Writing ./_site/docs/index.html from ./site/docs/index.md (njk)
[11ty] Writing ./_site/docs/mcp/index.html from ./site/docs/mcp.md (njk)
[11ty] Writing ./_site/docs/named-query/index.html from ./site/docs/named-query.md (njk)
[11ty] Writing ./_site/docs/opinions/index.html from ./site/docs/opinions.md (njk)
[11ty] Writing ./_site/docs/run-time-values/index.html from ./site/docs/run-time-values.md (njk)
[11ty] Writing ./_site/docs/safety/index.html from ./site/docs/safety.md (njk)
[11ty] Writing ./_site/docs/toolboxes/index.html from ./site/docs/toolboxes.md (njk)
[11ty] Writing ./_site/docs/tools/index.html from ./site/docs/tools.md (njk)
[11ty] Writing ./_site/docs/vision/index.html from ./site/docs/vision.md (njk)
[11ty] Writing ./_site/docs/vocabulary/index.html from ./site/docs/vocabulary.md (njk)
[11ty] Copied 15 Wrote 18 files in 0.17 seconds (v3.1.6)
AGENT-BUILD-RESULT {"status": "pass"}
```

The five new pages (`tools`, `named-query`, `toolboxes`, `run-time-values`, `cache-policy`) are
built. Not yet checked: the *content* of the built `_site/ns/agent/index.html` and the new pages.
In this sandbox only the builder's script may build the site, and it deletes `_site` when it
finishes; `npm run build`, `eleventy` and a local server need approval, and no browser is
installed. `ns/agent` renders from the same `buildModel` the vocabulary tests read, and those
tests find every 0.2 term in it, but that is not the same as reading the served page.

**Accepted on this evidence** (Dax, on mago#1768, 2026-12-18): 4.2 stands on the built page list
above and the vocabulary tests that find every 0.2 term in the model `ns/agent` renders from. No
static server and no headless browser were run; the screenshot check stays "not required". The
story has no QA lane and no preview server: Pax walks Michael through the change before he merges.
Re-run on the pushed branch at `d2dae7c`, 2026-12-18: `build-hydrai.sh` passed with the same 18
files written.

## 4.3 Each sensor fires

Each fault went in as an **uncommitted working-tree edit**, not a scratch commit: the worker pushes
the branch about once a minute when HEAD moves, so a scratch commit that was pushed and then
dropped would leave the branch needing a force-push. After each run, `git checkout -- <file>`
restored the file and `git status` came back clean.

| Requirement | Fault introduced | Failing test |
|---|---|---|
| `agent#` never names Hydra | `hydrai:Toolbox owl:equivalentClass hydra:Collection` appended to `agent.ttl` | `agent#: PURITY — names no Hydra or core# IRI, and its equivalences point out from agent#` |
| Equivalences point out from hydrAI | `dcat:theme owl:equivalentProperty hydrai:theme` appended to `agent.ttl` | `agent#: PURITY — names no Hydra or core# IRI, and its equivalences point out from agent#` |
| Every new term is declared, labelled and commented | `hydrai:staleWhileRevalidate` deleted | `agent#: declares the 0.2 caching`; `agent#: every cache term names the RFC 9111 or RFC 5861 directive it means` |
| The alignments hold | `rdfs:subClassOf dcat:Catalog` removed from `Toolbox` | `agent#: aligns Toolbox by subClassOf to http://www.w3.org/ns/dcat#Catalog` |
| The seed scheme has its four | `hydrai:export` deleted | `agent#: declares the 0.2 categories`; `agent#: the seed scheme purposes has exactly its four categories, each labelled and defined` |
| Shapes constrain | `ToolShape`'s `intent` cap loosened from 140 to 1000 | `agent#: shapes reject an intent longer than 140` |
| Prose follows `STYLE.md`'s mechanical rules | `A tool — stored by the server.` appended to `site/docs/tools.md` | `style: every page under site/ and both READMEs follow STYLE.md's mechanical rules` (`site/docs/tools.md:78: a spaced em dash; close it up (X—Y), as a pair`) |
| The client leaves run-time defaults unset | `select-view.ts` expands with `since: '2026-12-17'` filled in | `test/execute.test.ts > a parameter with a run-time default > is left unset when the agent gives no value` (eight other routing tests failed too, because the injected value reaches every template) |

The spec's two PURITY scenarios also have their own standing tests, which pass because PURITY
rejects them: `agent#: PURITY fails when agent# declares Toolbox equivalent to hydra:Collection` and
`agent#: PURITY fails on an equivalence with a foreign subject (dcat:theme ≡ hydrai:theme)`.

## Fix round 1 (review of PR 6)

Review 1 left five failing tests on `review/pr-6`, merged here unchanged. All pass now:

- `NamedQueryShape`'s mutation denylist named six of SPARQL 1.1 Update's operations. It names all
  nine now: COPY, MOVE and ADD were missing.
- Its `sh:not` pattern began with an inline `(?i)`. Neither SHACL's XPath regex nor JavaScript
  has inline flags, so a real engine could not compile it. The flag is now the nested shape's own
  `sh:flags "i"`. The test's SHACL checker stripped `(?i)` before it compiled, so it hid the fault.
  It now compiles each pattern as given, with that node's `sh:flags`. A new case,
  `agent#: shapes reject a named query that deletes in lower case`, shows the flag is honoured.
- PURITY checked the subject of an equivalence only, so `dcat:DataService rdfs:subClassOf
  hydrai:Tool` passed. It now rejects any statement whose named subject is not an `agent#` term or
  the ontology, whatever the predicate (design D3).

`ExampleQueryShape` (0.1, not in this change) carries the same `(?i)` pattern and the same short
denylist. The review filed it as pre-existing (options#151), so it stays as it is here.

## Fix round 2 (review of PR 6)

Review 2 left three failing tests on `review/pr-6`, merged here unchanged. All pass now. The cause
was `NamedQueryShape`'s prologue, `(PREFIX\s+\S*\s*<[^>]*>\s*)*`:

- Its prefix name, `\S*`, ran over anything up to the next space, so a whole update could hide in it
  behind a prefix named `SELECT`. A prefix name now holds no space, `:`, `<`, `>` or backslash.
- SPARQL decodes `\u` escapes before it parses (§19.2), so an escaped `D` hid `DELETE` from the
  denylist, and an escaped `>` or newline can end an IRI or a comment where the pattern doesn't
  see it. The prologue now admits no backslash at all, and an IRI only the characters SPARQL's
  IRIREF allows, less the backslash.
- It admitted PREFIX only. SPARQL's prologue also has BASE, and a comment may stand wherever
  whitespace may. Both are admitted now.

The same class has two more routes, each now a test of its own that a SPARQL 1.1 parser
(traqula) reads as an update: an escaped `>` ending a PREFIX or a BASE IRI, and an escaped newline
ending a comment. With the backslash taken out of the pattern's IRI and comment classes, all three
fail, so they hold the rule.

## QA kickback (Michael's walkthrough with Pax, 2026-12-18)

Michael sent PR 6 back at `267ab83` with three fixes, made in his order:

1. **The `dcat:service` quote.** `site/docs/toolboxes.md` now quotes DCAT 3 (§6.3.5) word for word:
   "A service that is listed in the catalog." The other three DCAT quotes were checked against the
   spec in the walkthrough and stand.
2. **The vendored client's local changes are pinned.** `examples/hydra-client/test/local-changes.test.ts`
   lists the lines this PR added to `src/query/tool.ts`, `src/agent/prompt.ts`, `test/execute.test.ts`
   and `test/prompt.test.ts`, and fails naming the file and the line when one is gone. It is in
   `sync-upstream.mjs`'s adaptations, so `npm run sync` never overwrites it; `UPSTREAM.md` lists it.
   The sensor fired: with the last added line of `src/query/tool.ts` deleted, `build-hydrai.sh` failed
   with
   ```
   FAIL  test/local-changes.test.ts > … > src/query/tool.ts still has its hydrAI 0.2 lines
   AssertionError: src/query/tool.ts has lost local changes (did `npm run sync` overwrite it from upstream?). Missing:
     src/query/tool.ts: toolbox offers an operation to add a tool, publish a query you will run again.
   ```
   and passed again once the line was restored.
3. **No regex decides whether a named query is a read.** Michael's decision of 2026-12-18: "A regex
   is weak sauce and will be riddled with false positives and false negatives." The two fix rounds
   above had shown both. `NamedQueryShape` keeps its datatype and count on `queryText` and loses the
   read-form `sh:pattern` and the `sh:not` keyword denylist. (It never had a length cap, so there was
   none to keep.) `NamedQuery`'s definition in `agent.ttl` and `site/docs/named-query.md` now say a
   server publishing a named query SHALL parse its text with a SPARQL 1.1 parser and refuse it unless
   it parses as a query (SELECT, ASK, CONSTRUCT or DESCRIBE), and SHOULD run it once before storing
   it, as MagoTech's `mago-named-queries` design D4 does with dotNetRDF. This departs from the shape
   as tasks 1.6 first built it; `tasks.md` records the decision under 1.6.

   The review tests that pinned the regex are gone or rewritten: the COPY, MOVE and ADD denylist
   cases, the two "deletes" cases, the `sh:flags` compile test, and the escaped-update rejections.
   In their place: `NamedQueryShape` has no `sh:pattern` or `sh:not`; it passes a BASE prologue, a
   comment line, `SELECT ?add …`, a plain `DELETE WHERE` and the escaped DELETE alike (each premise
   checked with traqula, a SPARQL 1.1 parser); `NamedQuery`'s comment and its page carry the parse
   rule; and the shape still rejects two query texts and a text that is not a string.

After the three fixes, `build-hydrai.sh` (`npm test && npm run build`) passed:

```
vocab:  ℹ tests 54  ℹ pass 54  ℹ fail 0
style:  ℹ tests 5   ℹ pass 5   ℹ fail 0
client: Test Files  25 passed | 4 skipped (29)
             Tests  382 passed | 27 skipped (409)
[11ty] Copied 15 Wrote 18 files
AGENT-BUILD-RESULT {"status": "pass"}
```

## Fix round after the QA kickback (reviews 1 and 2 of PR 6 at `152da0c`, `084f973`)

Review 1 left a test showing that the vocab tests import a SPARQL parser `package.json` did not
declare. `@traqula/parser-sparql-1-1` is now declared, at the 1.2.0 the lock already held. Review 2 left two tests on
`review/pr-6`, merged here unchanged. Both pass now:

- **`sh:maxLength` counts characters.** SHACL defines it as SPARQL's STRLEN. The shapes' checker
  in `vocab/vocab.test.mjs` counted UTF-16 units, so 140 emoji were refused as too long. It now
  counts code points (`[...v.value].length`). This is the checker's only length count.
- **CI runs the style check.** `.github/workflows/ci.yml` has a `npm run test:style` step beside
  `test:vocab` and the client's suite, so every check `npm test` makes also runs on a pull request.

`build-hydrai.sh` passed: vocab 56/56, style 6/6, client 382 passed and 27 skipped, site built,
`AGENT-BUILD-RESULT {"status": "pass"}`.

## 4.4 `openspec validate`

```
$ openspec validate hydrai-tool-vocabulary --strict
Change 'hydrai-tool-vocabulary' is valid
```

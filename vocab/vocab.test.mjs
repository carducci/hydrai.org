// Build-time validation of the published vocabulary. Run with `node --test` (see `npm run test:vocab`).
//
// This parses the actual `.ttl` sources and asserts the invariants that make HydrAI trustworthy:
//   • the ontologies parse and declare the terms the site and clients depend on;
//   • the invention layer (agent#) makes NO assertions about Hydra or the stewardship layer, and maps
//     its own terms out to other vocabularies (DCAT, SKOS, Dublin Core, PROV) as schema.org does;
//   • the stewardship layer (core#) carries ONLY equivalence axioms to canonical hydra: IRIs, and
//     mirrors the Hydra Core Vocabulary exactly (bijection) — so "HydrAI ⊇ Hydra" is a theorem.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'
import {
  SOURCES,
  readTurtle,
  parseStore,
  buildModel,
  toJsonLd,
  HYDRA_NS,
  STEWARDSHIP_NAMESPACES,
  EQUIVALENCE_PREDICATES,
} from './lib.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const bySlug = Object.fromEntries(SOURCES.map((s) => [s.slug, s]))

async function load(slug) {
  const source = bySlug[slug]
  const store = parseStore(await readTurtle(source))
  return { source, store, model: buildModel(store, source) }
}

const allQuads = (store) => store.getQuads(null, null, null, null)
const namedNodesIn = (quad) =>
  [quad.subject, quad.predicate, quad.object].filter((t) => t.termType === 'NamedNode')

// ── Every source parses and round-trips ──────────────────────────────────────────────────────────
for (const source of SOURCES) {
  test(`${source.slug}: parses, is non-empty, and its ontology is declared`, async () => {
    const { store, model } = await load(source.slug)
    assert.ok(store.size > 0, 'expected triples')
    assert.equal(model.ontology.iri, source.ontologyIri)
    assert.ok(model.ontology.title, 'ontology has a title')
    assert.ok(model.ontology.version, 'ontology has a version')
    assert.ok(model.ontology.comment, 'ontology has a comment')
  })

  test(`${source.slug}: JSON-LD serialization round-trips to a non-empty graph`, async () => {
    const { store } = await load(source.slug)
    const doc = await toJsonLd(store)
    const graph = doc['@graph'] ?? [doc]
    assert.ok(graph.length > 0, 'expected a non-empty @graph')
  })

  test(`${source.slug}: every declared term IRI is inside the partition namespace`, async () => {
    const { source: s, model } = await load(source.slug)
    for (const term of [...model.terms, ...model.shapes]) {
      assert.ok(term.iri.startsWith(s.namespace), `${term.iri} is outside ${s.namespace}`)
    }
  })
}

// ── agent# — the invention layer ─────────────────────────────────────────────────────────────────
test('agent#: declares the 0.1 orientation terms and shapes', async () => {
  const { model } = await load('agent')
  for (const local of [
    'greeting',
    'exampleQuery',
    'ExampleQuery',
    'intent',
    'queryText',
    'overEndpoint',
    'GreetingShape',
    'ExampleQueryShape',
  ]) {
    assert.ok(model.byLocal[local], `expected agent#${local} to be declared`)
  }
})

// openspec/changes/map-greeting-to-mcp-instructions: an MCP server's `instructions` is a channel for a greeting.
test("agent#: greeting's comment says the API's own MCP server can deliver it as `instructions`", async () => {
  const { model } = await load('agent')
  assert.match(model.byLocal.greeting.comment.replace(/\s+/g, ' '),
    /The API's own MCP server can deliver it as the protocol's `?instructions`?\./)
})

test("site: the Orientation row says `instructions` belongs to one protocol's connection, and no page says it died", async () => {
  const { readdir } = await import('node:fs/promises')
  const docs = resolve(here, '../site/docs')
  for (const name of (await readdir(docs)).filter((n) => n.endsWith('.md'))) {
    const page = (await readFile(resolve(docs, name), 'utf8')).replace(/\s+/g, ' ')
    assert.doesNotMatch(page, /died with/, `site/docs/${name} says MCP's instructions died`)
  }
  const vocabulary = await readFile(resolve(docs, 'vocabulary.md'), 'utf8')
  const row = vocabulary.split('\n').find((line) => line.startsWith('| **Orientation** |'))
  assert.ok(row, 'vocabulary.md has an Orientation row')
  assert.match(row, /`instructions` belongs to one protocol's connection/)
})

test('site: the greeting page limits `instructions` to the API\'s own publisher, and links the safety page', async () => {
  const page = await readFile(resolve(here, '../site/docs/greeting.md'), 'utf8')
  const start = page.indexOf('\n## Over MCP')
  assert.ok(start >= 0, 'greeting.md has a section on MCP')
  const end = page.indexOf('\n## ', start + 1)
  const section = page.slice(start, end < 0 ? undefined : end).replace(/\s+/g, ' ')
  assert.match(section, /runs an MCP server for its own API, configured with that API/)
  assert.match(section, /unchanged and within the 500-character cap/)
  assert.match(section, /sends no `instructions` at all/)
  assert.match(section, /does not pass a greeting on as `instructions`/)
  assert.match(section, /attributed and quarantined/)
  assert.match(section, /`instructions` grants a greeting no authority/)
  assert.match(section, /\]\(\/docs\/safety\/\)/)
  const safety = (await readFile(resolve(here, '../site/docs/safety.md'), 'utf8')).replace(/\s+/g, ' ')
  assert.match(safety, /attributed, quarantined, and never obeyed/)
  assert.match(safety, /never passes on a greeting from an API it does not control as `instructions`/)
})

// The 0.2 terms, by the groups of the proposal (openspec/changes/hydrai-tool-vocabulary).
const TERMS_0_2 = {
  tools: [
    'Tool', 'QueryTool', 'SearchTool', 'SparqlTool', 'NamedQuery', 'TransformTool', 'Template',
    'runBy', 'Runner', 'Server', 'Client', 'result', 'resultClass', 'revisionOf', 'creator',
  ],
  toolboxes: ['Toolbox', 'tool', 'toolbox', 'affordance', 'appliesTo'],
  categories: [
    'Category', 'CategoryScheme', 'broader', 'inScheme', 'theme',
    'purposes', 'report', 'briefing', 'lookup', 'export',
  ],
  values: ['valueType', 'default', 'RunTimeValue'],
  caching: [
    'CachePolicy', 'cachePolicy', 'cacheScope', 'CacheScope', 'PrivateCache', 'SharedCache', 'NoStore',
    'maxAge', 'staleWhileRevalidate', 'expiresAt',
  ],
  tiers: ['CapabilityTier', 'T0', 'T1', 'T2', 'T3', 'T4'],
  shapes: ['ToolShape', 'NamedQueryShape', 'ToolboxShape', 'CachePolicyShape'],
}

for (const [group, locals] of Object.entries(TERMS_0_2)) {
  test(`agent#: declares the 0.2 ${group}`, async () => {
    const { model } = await load('agent')
    for (const local of locals) {
      assert.ok(model.byLocal[local], `expected agent#${local} to be declared`)
    }
  })
}

const RDFS_NS = 'http://www.w3.org/2000/01/rdf-schema#'
const AGENT_NS = 'https://hydrai.org/ns/agent#'

/** Every class a class is a subclass of, transitively, by rdfs:subClassOf. */
function superClasses(store, iri) {
  const seen = new Set()
  const pending = [iri]
  while (pending.length) {
    for (const q of store.getQuads(pending.pop(), RDFS_NS + 'subClassOf', null, null)) {
      if (!seen.has(q.object.value)) {
        seen.add(q.object.value)
        pending.push(q.object.value)
      }
    }
  }
  return seen
}

test('agent#: a named query is a SPARQL tool, a query tool, a tool and a DCAT data service', async () => {
  const { store } = await load('agent')
  const supers = superClasses(store, AGENT_NS + 'NamedQuery')
  for (const iri of [
    AGENT_NS + 'SparqlTool',
    AGENT_NS + 'QueryTool',
    AGENT_NS + 'Tool',
    'http://www.w3.org/ns/dcat#DataService',
  ]) {
    assert.ok(supers.has(iri), `NamedQuery is not a subclass of ${iri}`)
  }
})

test('agent#: the client posture is stated on Client, and safety.md says the same', async () => {
  const { model } = await load('agent')
  assert.match(model.byLocal.Client.comment, /never runs client-run content verbatim/)
  assert.match(model.byLocal.runBy.comment, /never runs verbatim/)
  const safety = await readFile(resolve(here, '../site/docs/safety.md'), 'utf8')
  assert.match(safety, /`runBy` `Client`/)
  assert.match(safety, /never runs? (it|client-run content) verbatim/)
})

const PURPOSES = ['report', 'briefing', 'lookup', 'export']

test('agent#: the seed scheme purposes has exactly its four categories, each labelled and defined', async () => {
  const { store, model } = await load('agent')
  const RDF_TYPE = 'http://www.w3.org/1999/02/22-rdf-syntax-ns#type'
  assert.equal(store.getQuads(AGENT_NS + 'purposes', RDF_TYPE, AGENT_NS + 'CategoryScheme', null).length, 1,
    'purposes is not a CategoryScheme')
  const members = store
    .getQuads(null, AGENT_NS + 'inScheme', AGENT_NS + 'purposes', null)
    .map((q) => q.subject.value.slice(AGENT_NS.length))
    .sort()
  assert.deepEqual(members, [...PURPOSES].sort())
  for (const local of PURPOSES) {
    assert.equal(store.getQuads(AGENT_NS + local, RDF_TYPE, AGENT_NS + 'Category', null).length, 1,
      `${local} is not a Category`)
    assert.ok(model.byLocal[local].label, `${local} has no label`)
    assert.ok(model.byLocal[local].comment, `${local} has no definition`)
  }
})

test('agent#: an API extends the seed, and a tool themed with its category is found as a report', async () => {
  const { store } = await load('agent')
  const api = parseStore(`
    @prefix hydrai: <https://hydrai.org/ns/agent#> .
    @prefix ex: <https://api.example/> .
    ex:scheme a hydrai:CategoryScheme .
    ex:weekly a hydrai:Category ; hydrai:inScheme ex:scheme ; hydrai:broader hydrai:report .
    ex:sales a hydrai:NamedQuery ; hydrai:theme ex:weekly .
    ex:who a hydrai:NamedQuery ; hydrai:theme hydrai:lookup .
  `)
  for (const q of allQuads(store)) api.addQuad(q)
  const narrowerOrSelf = (category) => {
    const found = new Set([category])
    const pending = [category]
    while (pending.length) {
      for (const q of api.getQuads(null, AGENT_NS + 'broader', pending.pop(), null)) {
        if (found.has(q.subject.value)) continue
        found.add(q.subject.value)
        pending.push(q.subject.value)
      }
    }
    return found
  }
  const reports = narrowerOrSelf(AGENT_NS + 'report')
  const tools = api
    .getQuads(null, AGENT_NS + 'theme', null, null)
    .filter((q) => reports.has(q.object.value))
    .map((q) => q.subject.value)
  assert.deepEqual(tools, ['https://api.example/sales'])
})

test('agent#: CapabilityTier has exactly T0 to T4, each requiring the one beneath it', async () => {
  const { store, model } = await load('agent')
  const RDF_NS = 'http://www.w3.org/1999/02/22-rdf-syntax-ns#'
  const tiers = store.getSubjects(RDF_NS + 'type', AGENT_NS + 'CapabilityTier', null).map((s) => s.value)
  assert.deepEqual(tiers.sort(), ['T0', 'T1', 'T2', 'T3', 'T4'].map((local) => AGENT_NS + local))
  for (const [index, tier] of tiers.entries()) {
    const local = tier.slice(AGENT_NS.length)
    assert.equal(model.byLocal[local].kindLabel, 'named individual')
    assert.ok(model.byLocal[local].label.startsWith(`${local}: `), `${local}'s label does not name it`)
    const requires = store.getObjects(tier, 'http://purl.org/dc/terms/requires', null).map((o) => o.value)
    assert.deepEqual(requires, index === 0 ? [] : [tiers[index - 1]], `${local} requires the wrong tier`)
  }
})

test('agent#: RunTimeValue is a mechanism without instances', async () => {
  const { store } = await load('agent')
  const RDF_TYPE = 'http://www.w3.org/1999/02/22-rdf-syntax-ns#type'
  const instances = store.getQuads(null, RDF_TYPE, AGENT_NS + 'RunTimeValue', null).map((q) => q.subject.value)
  assert.deepEqual(instances, [], 'hydrAI declares no run-time value; what "today" means is the API\'s')
})

test('agent#: every cache term names the RFC 9111 or RFC 5861 directive it means', async () => {
  const { model } = await load('agent')
  const directives = {
    PrivateCache: ['private', 'RFC 9111'],
    SharedCache: ['public', 'RFC 9111'],
    NoStore: ['no-store', 'RFC 9111'],
    maxAge: ['max-age', 'RFC 9111'],
    staleWhileRevalidate: ['stale-while-revalidate', 'RFC 5861'],
    expiresAt: ['Expires', 'RFC 9111'],
  }
  for (const [local, [directive, rfc]] of Object.entries(directives)) {
    const { comment } = model.byLocal[local]
    assert.ok(comment.includes(directive), `${local}'s comment does not name ${directive}`)
    assert.ok(comment.includes(rfc), `${local}'s comment does not name ${rfc}`)
  }
  for (const local of ['maxAge', 'staleWhileRevalidate']) {
    assert.equal(model.byLocal[local].range, 'http://www.w3.org/2001/XMLSchema#duration')
  }
})

test('agent#: the ontology is at version 0.2', async () => {
  const { model } = await load('agent')
  assert.equal(model.ontology.version, '0.2')
})

test('agent#: every term carries a label and a comment (invention-layer completeness)', async () => {
  const { model } = await load('agent')
  for (const term of model.terms) {
    assert.ok(term.label, `${term.curie} is missing a label`)
    assert.ok(term.comment, `${term.curie} is missing a comment`)
  }
  for (const shape of model.shapes) {
    assert.ok(shape.comment, `${shape.curie} is missing a comment`)
  }
})

// PURITY: agent# never names a hydra: or core# IRI, and maps out as schema.org does: an equivalence
// axiom in agent# has an agent# subject and an object outside hydrAI and Hydra. Mirroring Hydra by
// equivalence is core#'s alone.
const HYDRAI_NS = 'https://hydrai.org/ns/'
const AGENT_ONTOLOGY = 'https://hydrai.org/ns/agent'

function purityViolations(store) {
  const violations = []
  for (const quad of allQuads(store)) {
    for (const node of namedNodesIn(quad)) {
      if (STEWARDSHIP_NAMESPACES.some((ns) => node.value.startsWith(ns))) {
        violations.push(`agent# references a stewardship IRI (${node.value}); the invention layer must be pure`)
      }
    }
    // hydrAI never asserts anything about another vocabulary's terms (design D3): an equivalence, a
    // subsumption or any other statement has agent# (or the ontology itself) as its subject.
    if (quad.subject.termType === 'NamedNode' && !quad.subject.value.startsWith(AGENT_NS) && quad.subject.value !== AGENT_ONTOLOGY) {
      violations.push(`agent# asserts ${quad.predicate.value} about a foreign term (${quad.subject.value}); its subject must be an agent# term`)
    }
    if (!EQUIVALENCE_PREDICATES.includes(quad.predicate.value)) continue
    const object = quad.object.value
    if (quad.object.termType !== 'NamedNode' || object.startsWith(HYDRAI_NS) || object.startsWith(HYDRA_NS)) {
      violations.push(`agent# maps ${quad.subject.value} to ${object}; an equivalence points out of hydrAI and Hydra`)
    }
  }
  return violations
}

/** agent.ttl with extra Turtle appended, for the cases PURITY must reject. */
async function agentWith(extra) {
  const ttl = await readTurtle(bySlug.agent)
  return parseStore(`${ttl}\n${extra}`)
}

test('agent#: PURITY fails when agent# declares Toolbox equivalent to hydra:Collection', async () => {
  const store = await agentWith(
    '<https://hydrai.org/ns/agent#Toolbox> <http://www.w3.org/2002/07/owl#equivalentClass> <http://www.w3.org/ns/hydra/core#Collection> .',
  )
  assert.match(purityViolations(store).join('\n'), /hydra\/core#Collection/)
})

test('agent#: PURITY fails on an equivalence with a foreign subject (dcat:theme ≡ hydrai:theme)', async () => {
  const store = await agentWith(
    '<http://www.w3.org/ns/dcat#theme> <http://www.w3.org/2002/07/owl#equivalentProperty> <https://hydrai.org/ns/agent#theme> .',
  )
  assert.match(purityViolations(store).join('\n'), /dcat#theme/)
})

test('agent#: PURITY — names no Hydra or core# IRI, and its equivalences point out from agent#', async () => {
  const { store } = await load('agent')
  assert.deepEqual(purityViolations(store), [])
})

// Design D3's mapping table, row by row.
const DCAT = 'http://www.w3.org/ns/dcat#'
const SKOS = 'http://www.w3.org/2004/02/skos/core#'
const OWL_NS = 'http://www.w3.org/2002/07/owl#'
const ALIGNMENTS = [
  ['Category', OWL_NS + 'equivalentClass', SKOS + 'Concept'],
  ['CategoryScheme', OWL_NS + 'equivalentClass', SKOS + 'ConceptScheme'],
  ['broader', OWL_NS + 'equivalentProperty', SKOS + 'broader'],
  ['inScheme', OWL_NS + 'equivalentProperty', SKOS + 'inScheme'],
  ['theme', OWL_NS + 'equivalentProperty', DCAT + 'theme'],
  ['creator', OWL_NS + 'equivalentProperty', 'http://purl.org/dc/terms/creator'],
  ['revisionOf', OWL_NS + 'equivalentProperty', 'http://www.w3.org/ns/prov#wasRevisionOf'],
  ['Tool', RDFS_NS + 'subClassOf', DCAT + 'DataService'],
  ['Toolbox', RDFS_NS + 'subClassOf', DCAT + 'Catalog'],
  ['tool', RDFS_NS + 'subPropertyOf', DCAT + 'service'],
]

for (const [local, predicate, object] of ALIGNMENTS) {
  test(`agent#: aligns ${local} by ${predicate.split('#')[1]} to ${object}`, async () => {
    const { store } = await load('agent')
    assert.equal(store.getQuads(AGENT_NS + local, predicate, object, null).length, 1)
  })
}

// ── Shapes: a good and a bad instance of each ───────────────────────────────────────────────────
// No SHACL engine is a dependency here, so this evaluates the SHACL Core constraints agent.ttl's
// shapes use, from agent.ttl itself, and throws on any constraint it does not know rather than pass it.
const SH = 'http://www.w3.org/ns/shacl#'
const RDF_NS = 'http://www.w3.org/1999/02/22-rdf-syntax-ns#'

function shaclViolations(vocab, data) {
  const graph = parseStore('')
  for (const q of [...allQuads(vocab), ...allQuads(data)]) graph.addQuad(q)
  const lists = vocab.extractLists()
  const one = (s, p) => vocab.getQuads(s, SH + p, null, null)[0]?.object
  const isA = (node, cls) =>
    graph.getQuads(node, RDF_NS + 'type', null, null).some((q) => q.object.value === cls || superClasses(graph, q.object.value).has(cls))
  // As a SHACL engine compiles it: the pattern as given, with its sh:flags; no inline flags.
  const matches = (value, pattern, flags = '') => new RegExp(pattern, flags).test(value.value)
  const KNOWN = new Set(['path', 'datatype', 'nodeKind', 'minCount', 'maxCount', 'maxLength', 'pattern', 'flags', 'not', 'in', 'hasValue', 'class'])

  const violations = []
  for (const shape of vocab.getQuads(null, RDF_NS + 'type', SH + 'NodeShape', null).map((q) => q.subject)) {
    const targetClass = one(shape, 'targetClass')
    const targetSubjectsOf = one(shape, 'targetSubjectsOf')
    const focus = new Set([
      ...(targetClass ? graph.getQuads(null, RDF_NS + 'type', null, null).filter((q) => isA(q.subject, targetClass.value)) : []),
      ...(targetSubjectsOf ? graph.getQuads(null, targetSubjectsOf.value, null, null) : []),
    ].map((q) => q.subject))
    for (const prop of vocab.getQuads(shape, SH + 'property', null, null).map((q) => q.object)) {
      for (const q of vocab.getQuads(prop, null, null, null)) {
        if (!KNOWN.has(q.predicate.value.slice(SH.length))) throw new Error(`unknown constraint ${q.predicate.value}`)
      }
      const path = one(prop, 'path').value
      const c = (name) => one(prop, name)
      for (const node of focus) {
        const values = graph.getQuads(node, path, null, null).map((q) => q.object)
        const fail = (why) => violations.push(`${shape.value.split('#')[1]}: ${node.value} ${path.split('#')[1]} ${why}`)
        if (c('minCount') && values.length < Number(c('minCount').value)) fail(`has fewer than ${c('minCount').value} values`)
        if (c('maxCount') && values.length > Number(c('maxCount').value)) fail(`has more than ${c('maxCount').value} values`)
        if (c('hasValue') && !values.some((v) => v.equals(c('hasValue')))) fail(`lacks ${c('hasValue').value}`)
        for (const v of values) {
          if (c('datatype') && !(v.termType === 'Literal' && v.datatype.value === c('datatype').value)) fail(`is not a ${c('datatype').value}`)
          if (c('nodeKind')) {
            const kind = c('nodeKind').value.slice(SH.length)
            const ok = kind === 'IRI' ? v.termType === 'NamedNode' : kind === 'BlankNodeOrIRI' ? v.termType !== 'Literal' : v.termType === 'Literal'
            if (!ok) fail(`is not a ${kind}`)
          }
          // SHACL's sh:maxLength is SPARQL's STRLEN, which counts characters, not UTF-16 units.
          if (c('maxLength') && [...v.value].length > Number(c('maxLength').value)) fail(`is longer than ${c('maxLength').value}`)
          if (c('pattern') && !matches(v, c('pattern').value, c('flags')?.value)) fail('does not match its pattern')
          const not = c('not')
          if (not) {
            const notPattern = vocab.getQuads(not, SH + 'pattern', null, null)[0]?.object
            if (!notPattern) throw new Error('sh:not is evaluated for sh:pattern only')
            const notFlags = vocab.getQuads(not, SH + 'flags', null, null)[0]?.object.value
            if (matches(v, notPattern.value, notFlags)) fail('matches a forbidden pattern')
          }
          if (c('in') && !lists[c('in').value].some((m) => m.equals(v))) fail(`${v.value} is not in its list`)
          if (c('class') && !isA(v, c('class').value)) fail(`is not a ${c('class').value}`)
        }
      }
    }
  }
  return violations
}

const PREFIXES_TTL = `
  @prefix hydrai: <https://hydrai.org/ns/agent#> .
  @prefix xsd: <http://www.w3.org/2001/XMLSchema#> .
  @prefix ex: <https://api.example/> .
`
const GOOD_TOOLS = `${PREFIXES_TTL}
  ex:box a hydrai:Toolbox ; hydrai:tool ex:weekly .
  ex:weekly a hydrai:NamedQuery ;
    hydrai:intent "Sales this week, by region" ;
    hydrai:runBy hydrai:Server ;
    hydrai:queryText "PREFIX ex: <https://api.example/> SELECT ?r (SUM(?a) AS ?t) WHERE { ?s ex:region ?r ; ex:amount ?a } GROUP BY ?r" ;
    hydrai:result ex:weekly-result ;
    hydrai:theme hydrai:report ;
    hydrai:cachePolicy [ a hydrai:CachePolicy ; hydrai:cacheScope hydrai:PrivateCache ; hydrai:maxAge "PT5M"^^xsd:duration ] .
`

test('agent#: shapes accept a good toolbox, named query and cache policy', async () => {
  const { store } = await load('agent')
  assert.deepEqual(shaclViolations(store, parseStore(GOOD_TOOLS)), [])
})

// Each bad instance, and the violation it must raise.
const BAD_TOOLS = {
  'an intent longer than 140': [`ex:t a hydrai:Tool ; hydrai:intent "${'x'.repeat(141)}" .`, /^ToolShape: .* intent is longer than 140/],
  'a named query without query text': ['ex:q a hydrai:NamedQuery ; hydrai:runBy hydrai:Server .', /^NamedQueryShape: .* queryText has fewer/],
  'a named query run by the client': [
    'ex:q a hydrai:NamedQuery ; hydrai:runBy hydrai:Client ; hydrai:queryText "SELECT * WHERE { ?s ?p ?o }" .',
    /^NamedQueryShape: .* runBy lacks .*#Server/,
  ],
  'a named query with two query texts': [
    'ex:q a hydrai:NamedQuery ; hydrai:runBy hydrai:Server ; hydrai:queryText "SELECT * WHERE { ?s ?p ?o }", "ASK { ?s ?p ?o }" .',
    /^NamedQueryShape: .* queryText has more than 1/,
  ],
  'a named query whose text is not a string': [
    'ex:q a hydrai:NamedQuery ; hydrai:runBy hydrai:Server ; hydrai:queryText <https://api.example/query.rq> .',
    /^NamedQueryShape: .* queryText is not a .*#string/,
  ],
  'a toolbox listing a tool by name, not IRI': ['ex:b a hydrai:Toolbox ; hydrai:tool "weekly sales" .', /^ToolboxShape: .* tool is not a IRI/],
  'a cache scope hydrAI does not declare': ['ex:p a hydrai:CachePolicy ; hydrai:cacheScope ex:Somewhere .', /^CachePolicyShape: .* cacheScope .* not in its list/],
  'a max age in seconds, not a duration': ['ex:p a hydrai:CachePolicy ; hydrai:maxAge 300 .', /^CachePolicyShape: .* maxAge is not a .*#duration/],
}

for (const [name, [ttl, expected]] of Object.entries(BAD_TOOLS)) {
  test(`agent#: shapes reject ${name}`, async () => {
    const { store } = await load('agent')
    const violations = shaclViolations(store, parseStore(`${PREFIXES_TTL}\n${ttl}`))
    assert.ok(violations.some((v) => expected.test(v)), `expected ${expected}, got ${JSON.stringify(violations)}`)
  })
}

// ── Review of PR 6 ──────────────────────────────────────────────────────────────────────────────
// Spec: a mapping is "always with the agent# term as subject"; design D3: "hydrAI never asserts anything
// about another vocabulary's terms". PURITY checks the subject only of an equivalence axiom.
test('agent#: PURITY fails on a subsumption with a foreign subject (dcat:DataService ⊑ hydrai:Tool)', async () => {
  const store = await agentWith(
    '<http://www.w3.org/ns/dcat#DataService> <http://www.w3.org/2000/01/rdf-schema#subClassOf> <https://hydrai.org/ns/agent#Tool> .',
  )
  assert.match(purityViolations(store).join('\n'), /dcat#DataService/)
})

for (const [text, refused] of [['SELECT ?s WHERE { ?s ?p ?o }', false], ['SELECT ?s WHERE { ?s ?p ?o } ; drop ALL', true]]) {
  test(`agent#: ExampleQueryShape ${refused ? 'refuses' : 'passes'} ${text}`, async () => {
    const { store } = await load('agent')
    const ttl = `${PREFIXES_TTL}\nex:q a hydrai:ExampleQuery ; hydrai:queryText "${text}" .`
    assert.equal(shaclViolations(store, parseStore(ttl)).some((v) => v.startsWith('ExampleQueryShape:')), refused)
  })
}

// ── Whether a named query is a read (Michael's decision, 2026-12-18) ─────────────────────────────
// The reviews of PR 6 found a regex on queryText wrong both ways: an escaped DELETE behind a PREFIX
// passed as a read (SPARQL decodes \u escapes before it parses, §19.2), and "SELECT ?add" was refused.
// SPARQL is not a regular language. So the shape no longer claims to tell a read from an update; the
// publishing server parses the text with a SPARQL 1.1 parser and refuses anything but a query. These
// tests hold that: the shape has no pattern, it passes an update as readily as a read, and NamedQuery's
// definition and its page put the decision on the parser. Traqula (Comunica's parser, in this tree) is
// the parser the premises use.
async function sparqlKind(text) {
  const { Parser } = await import('@traqula/parser-sparql-1-1')
  const parsed = new Parser().parse(text)
  return parsed.type === 'update' ? 'update' : parsed.subType
}

async function namedQueryViolations(text) {
  const { store } = await load('agent')
  const ttl = `ex:q a hydrai:NamedQuery ; hydrai:runBy hydrai:Server ; hydrai:queryText ${JSON.stringify(text)} .`
  return shaclViolations(store, parseStore(`${PREFIXES_TTL}\n${ttl}`)).filter((v) => v.startsWith('NamedQueryShape:'))
}

test('agent#: NamedQueryShape has no sh:pattern or sh:not: it does not claim to tell a read from an update', async () => {
  const { store } = await load('agent')
  const found = []
  const walk = (node) => {
    for (const q of store.getQuads(node, null, null, null)) {
      if (q.predicate.value === SH + 'pattern' || q.predicate.value === SH + 'not') found.push(q.predicate.value)
      if (q.object.termType === 'BlankNode') walk(q.object)
    }
  }
  assert.ok(store.getQuads(AGENT_NS + 'NamedQueryShape', null, null, null).length > 0, 'NamedQueryShape is declared')
  walk(store.getQuads(AGENT_NS + 'NamedQueryShape', null, null, null)[0].subject)
  assert.deepEqual(found, [])
})

// Reads the regex refused, and updates it let through: the shape says the same of every one of them.
for (const [name, text, kind] of [
  ['a read whose prologue has a BASE', 'BASE <https://api.example/> SELECT ?s WHERE { ?s <region> ?r }', 'select'],
  ['a read whose prologue has a comment line', '# Sales this week, by region\nSELECT ?s WHERE { ?s ?p ?o }', 'select'],
  ['a read with a variable named ?add', 'SELECT ?add WHERE { ?add ?p ?o }', 'select'],
  ['an update', 'DELETE WHERE { ?s ?p ?o }', 'update'],
  ['an escaped DELETE behind a PREFIX', 'PREFIX SELECT:<http://e/>\\u0044ELETE{?s<http://e/p>?o}WHERE{?s<http://e/p>?o.?s <http://e/q> SELECT:x}', 'update'],
]) {
  test(`agent#: NamedQueryShape passes ${name}; the publishing server's parser decides`, async () => {
    assert.equal(await sparqlKind(text), kind, `the premise: a SPARQL 1.1 parser reads this as ${kind}`)
    assert.deepEqual(await namedQueryViolations(text), [])
  })
}

test('agent#: NamedQuery and its page say the publishing server parses the text and refuses anything but a query', async () => {
  const { model } = await load('agent')
  const RULE = /SHALL parse its (queryText|text) with a SPARQL 1\.1 parser and refuse it unless it parses as a query \(`?SELECT`?, `?ASK`?, `?CONSTRUCT`? or `?DESCRIBE`?\)/
  const RUN_ONCE = /SHOULD run it once before (it stores it|storing it)/
  const comment = model.byLocal.NamedQuery.comment.replace(/\s+/g, ' ')
  assert.match(comment, RULE)
  assert.match(comment, RUN_ONCE)
  const page = (await readFile(resolve(here, '../site/docs/named-query.md'), 'utf8')).replace(/\*\*/g, '').replace(/\s+/g, ' ')
  assert.match(page, RULE)
  assert.match(page, RUN_ONCE)
  assert.match(page, /makes no claim that the text is a read/)
})

// read-json-ld-result-sets: overEndpoint names the endpoint of any query, and the named query page
// shows a next page as an IRI and as a query, and says why the query has no IRI.
test('agent#: overEndpoint names the endpoint of any query, and the named query page shows a next page', async () => {
  const { model } = await load('agent')
  assert.equal(model.byLocal.overEndpoint.comment, 'The endpoint a query runs against.')
  assert.doesNotMatch(model.byLocal.overEndpoint.comment, /example/)
  const page = await readFile(resolve(here, '../site/docs/named-query.md'), 'utf8')
  const section = page.split('\n## A next page\n')[1]?.split('\n## ')[0] ?? ''
  assert.ok(section, 'site/docs/named-query.md has a section "A next page"')
  assert.match(section, /hydra:next <[^>]+> \./)
  assert.match(section, /hydra:next \[\s+hydrai:queryText\s+"[^"]+" ;\s+hydrai:overEndpoint <[^>]+> \]/)
  assert.match(section.replace(/\s+/g, ' '), /has no IRI on purpose/)
  assert.match(section, /log/)
})

// Review of PR 6 at 152da0c: the premise tests above import a SPARQL parser the root package.json does
// not declare. It resolves only because npm hoists it from hydra-client's @comunica dependency, so a
// sync that reconciles hydra-client's dependencies to upstream's can remove it, or move it to another
// major version, under `npm run test:vocab`.
test('review: every package vocab/ and site/ code imports is declared in the root package.json', async () => {
  const { readdir } = await import('node:fs/promises')
  const pkg = JSON.parse(await readFile(resolve(here, '../package.json'), 'utf8'))
  const declared = new Set(Object.keys({ ...pkg.dependencies, ...pkg.devDependencies }))
  const undeclared = []
  for (const dir of ['vocab', 'site']) {
    for (const name of await readdir(resolve(here, '..', dir))) {
      if (!name.endsWith('.mjs')) continue
      const text = await readFile(resolve(here, '..', dir, name), 'utf8')
      for (const [, spec] of text.matchAll(/(?:\bfrom\s+|\bimport\s*\(\s*)['"]([^'"]+)['"]/g)) {
        if (spec.startsWith('.') || spec.startsWith('node:')) continue
        const pkgName = spec.startsWith('@') ? spec.split('/').slice(0, 2).join('/') : spec.split('/')[0]
        if (!declared.has(pkgName)) undeclared.push(`${dir}/${name}: ${pkgName}`)
      }
    }
  }
  assert.deepEqual(undeclared, [])
})

// Review 2 of PR 6 at 084f973: SHACL defines sh:maxLength as SPARQL's STRLEN (SHACL §4.4.2), which
// counts characters. The shapes' checker counts JavaScript's UTF-16 code units, so an intent of 140
// characters outside the BMP is refused here though a SHACL engine accepts it, and the "intent longer
// than 140" case is not tested against what SHACL means by 140.
test('agent#: shapes accept an intent of exactly 140 characters, counted as SHACL counts them (outside the BMP)', async () => {
  const { store } = await load('agent')
  const intent = '📈'.repeat(140)
  assert.equal([...intent].length, 140, 'the premise: 140 characters, as SPARQL STRLEN counts them')
  const violations = shaclViolations(store, parseStore(`${PREFIXES_TTL}\nex:t a hydrai:Tool ; hydrai:intent "${intent}" .`))
  assert.deepEqual(violations, [])
})

// ── core# — the stewardship layer ────────────────────────────────────────────────────────────────
test('core#: every mirror subject carries EXACTLY ONE equivalence axiom to a canonical hydra: IRI', async () => {
  const { source, store } = await load('core')
  const perSubject = new Map()
  for (const quad of allQuads(store)) {
    if (quad.subject.value === source.ontologyIri) continue // the ontology header is not a mirror term
    assert.ok(
      quad.subject.value.startsWith(source.namespace),
      `core# has a foreign subject: ${quad.subject.value}`,
    )
    assert.ok(
      EQUIVALENCE_PREDICATES.includes(quad.predicate.value),
      `core#${quad.subject.value} carries a non-equivalence axiom (${quad.predicate.value}) — a mirror may say only its equivalence`,
    )
    assert.ok(
      quad.object.termType === 'NamedNode' && quad.object.value.startsWith(HYDRA_NS),
      `core# equivalence points at ${quad.object.value}, not a canonical hydra: IRI`,
    )
    perSubject.set(quad.subject.value, (perSubject.get(quad.subject.value) ?? 0) + 1)
  }
  for (const [subject, count] of perSubject) {
    assert.equal(count, 1, `${subject} carries ${count} axioms; a mirror carries exactly one`)
  }
})

test('core#: hydra: never appears as a subject (the assertion is always hydrai → hydra)', async () => {
  const { store } = await load('core')
  for (const quad of allQuads(store)) {
    assert.ok(!quad.subject.value.startsWith(HYDRA_NS), `hydra: term ${quad.subject.value} is a subject in core#`)
  }
})

test('core#: BIJECTION — mirrors exactly the Hydra Core Vocabulary, 1:1', async () => {
  const { store } = await load('core')

  // The authoritative Hydra term set: the vocabulary the reference client bundles.
  const ctxPath = resolve(here, '../examples/hydra-client/src/rdf/contexts/hydra-context.json')
  const ctx = JSON.parse(await readFile(ctxPath, 'utf8'))
  const hydraTerms = new Set(
    (ctx.defines ?? [])
      .map((d) => d['@id'])
      .filter((id) => typeof id === 'string' && id.startsWith('hydra:'))
      .map((id) => HYDRA_NS + id.slice('hydra:'.length)),
  )

  // The set core# actually mirrors: the objects of its equivalence axioms.
  const mirrored = []
  for (const quad of allQuads(store)) {
    if (EQUIVALENCE_PREDICATES.includes(quad.predicate.value)) mirrored.push(quad.object.value)
  }
  const mirroredSet = new Set(mirrored)

  assert.equal(mirrored.length, mirroredSet.size, 'a Hydra term is mirrored more than once')

  const missing = [...hydraTerms].filter((t) => !mirroredSet.has(t))
  const extra = [...mirroredSet].filter((t) => !hydraTerms.has(t))
  assert.deepEqual(missing, [], `core# fails to mirror Hydra terms: ${missing.join(', ')}`)
  assert.deepEqual(extra, [], `core# mirrors non-Hydra-core terms: ${extra.join(', ')}`)
})

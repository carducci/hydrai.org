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

function purityViolations(store) {
  const violations = []
  for (const quad of allQuads(store)) {
    for (const node of namedNodesIn(quad)) {
      if (STEWARDSHIP_NAMESPACES.some((ns) => node.value.startsWith(ns))) {
        violations.push(`agent# references a stewardship IRI (${node.value}); the invention layer must be pure`)
      }
    }
    if (!EQUIVALENCE_PREDICATES.includes(quad.predicate.value)) continue
    if (!quad.subject.value.startsWith(AGENT_NS)) {
      violations.push(`agent# asserts an equivalence about a foreign term (${quad.subject.value}); its subject must be an agent# term`)
    }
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

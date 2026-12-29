import jsonld from 'jsonld'

import { rebaseAndDisclose, type DisclosureDeps } from '../execute/origin'
import type { DocumentLoader } from '../rdf/document-loader'
import type { SessionGraph, TermLike } from '../rdf/session-graph'
import { GRAPHS, HYDRA, HYDRAI, RDF, RS } from '../rdf/terms'

import type { NextPage } from './results'

/**
 * A result set read out of a graph (query-results-and-echo, design D1; read-json-ld-result-sets, D1).
 *
 * One reader for both places an `rs:ResultSet` arrives: a resource `follow` or `get_resource` read into
 * the session's store, and a query's answer an endpoint served as JSON-LD, read into a graph of its own.
 * The rows come out the same either way, so the table the model sees does not depend on the door.
 */

export interface ResultSetReading {
  readonly variables: readonly string[]
  readonly rows: readonly Record<string, string>[]
  /** An ASK's `rs:boolean`, as many as were given; empty for a `SELECT`. */
  readonly answers: readonly boolean[]
  /** The next page its `hydra:next` describes, or `null` when it has none. */
  readonly next: NextPage | null
}

/**
 * The variables of the document's first `rs:ResultSet`, in the order the document gives them.
 *
 * The answer to a query is often a blank node, which `valuesInDocumentOrder` cannot name, so this one
 * finds the result set by its type. A document that cannot be expanded gives nothing, and the reader
 * falls back to the store's order.
 */
export async function variablesInDocumentOrder(
  document: unknown,
  loader: DocumentLoader,
  sourceUrl: string,
): Promise<string[]> {
  let expanded: unknown
  try {
    expanded = await jsonld.expand(document as jsonld.JsonLdDocument, {
      documentLoader: loader as never,
      base: sourceUrl,
    })
  } catch {
    return []
  }

  const find = (node: unknown): string[] | null => {
    if (Array.isArray(node)) {
      for (const item of node) {
        const found = find(item)
        if (found) return found
      }
      return null
    }
    if (node === null || typeof node !== 'object') return null
    const record = node as Record<string, unknown>
    const types = record['@type']
    if (Array.isArray(types) && types.includes(RS.ResultSet)) {
      const values = (record[RS.resultVariable] ?? []) as Record<string, unknown>[]
      return values.map((value) => value['@value'] ?? value['@id']).filter((v) => v != null).map(String)
    }
    for (const nested of Object.values(record)) {
      const found = find(nested)
      if (found) return found
    }
    return null
  }
  return find(expanded) ?? []
}

/** The subject typed `rs:ResultSet` in the data graph, or `null` when there is none. */
export function resultSetSubject(graph: Pick<SessionGraph, 'match'>): TermLike | null {
  const [typed] = graph.match(null, RDF.type, RS.ResultSet, GRAPHS.data)
  return typed ? typed.subject : null
}

/**
 * The result set at `subject`, or `null` when it is not one.
 *
 * Columns come from `rs:resultVariable` in document order — which the store does not keep, so the
 * caller passes the order the document gave in `columnOrder` — and rows from `rs:solution` by
 * `rs:index`, input order where a solution has none. A cell is its binding's `rs:value`: an IRI as one,
 * a literal by its lexical form, absent when the variable is unbound.
 */
export function readResultSet(
  graph: Pick<SessionGraph, 'match'>,
  subject: TermLike,
  columnOrder: readonly string[] = [],
): ResultSetReading | null {
  if (graph.match(subject, RDF.type, RS.ResultSet, GRAPHS.data).length === 0) return null

  const answers = graph
    .match(subject, RS.boolean, null, GRAPHS.data)
    .map((answer) => answer.object.value === 'true' || answer.object.value === '1')

  // The recorded order, for the variables still held; any others after it, in the store's order.
  const held = graph.match(subject, RS.resultVariable, null, GRAPHS.data).map((quad) => quad.object.value)
  const ordered = columnOrder.filter((variable) => held.includes(variable))
  const variables = [...new Set([...ordered, ...held])]

  const solutions = graph.match(subject, RS.solution, null, GRAPHS.data).map((quad, position) => {
    const [index] = graph.match(quad.object, RS.index, null, GRAPHS.data)
    const row: Record<string, string> = {}
    for (const binding of graph.match(quad.object, RS.binding, null, GRAPHS.data)) {
      const [variable] = graph.match(binding.object, RS.variable, null, GRAPHS.data)
      const [value] = graph.match(binding.object, RS.value, null, GRAPHS.data)
      if (variable && value) row[variable.object.value] = value.object.value
    }
    const indexed = index ? Number(index.object.value) : Number.NaN
    return { row, position, index: Number.isFinite(indexed) ? indexed : null }
  })
  solutions.sort((a, b) => {
    if (a.index !== null && b.index !== null && a.index !== b.index) return a.index - b.index
    if (a.index !== null && b.index === null) return -1
    if (a.index === null && b.index !== null) return 1
    return a.position - b.position
  })

  return { variables, rows: solutions.map((solution) => solution.row), answers, next: readNext(graph, subject) }
}

/**
 * A next page's IRI on the session's origin, after the usual rebasing and its disclosure; any other
 * shape as it was.
 */
export function rebaseNext(next: NextPage | null, deps: DisclosureDeps): NextPage | null {
  if (next === null || !('iri' in next)) return next
  return { iri: rebaseAndDisclose(next.iri, "A result set's hydra:next", deps) }
}

/**
 * The result set's `hydra:next`, as the shape it is (design D2): a node carrying `hydrai:queryText` is a
 * query, with its `hydrai:overEndpoint`; any other IRI is a page to read; anything else is unread.
 */
function readNext(graph: Pick<SessionGraph, 'match'>, subject: TermLike): NextPage | null {
  const [next] = graph.match(subject, HYDRA.next, null, GRAPHS.data)
  if (!next) return null
  const target = next.object

  if (target.termType === 'NamedNode' || target.termType === 'BlankNode') {
    const [text] = graph.match(target, HYDRAI.queryText, null, GRAPHS.data)
    if (text && text.object.termType === 'Literal') {
      const [endpoint] = graph.match(target, HYDRAI.overEndpoint, null, GRAPHS.data)
      return {
        query: text.object.value,
        endpoint: endpoint && endpoint.object.termType === 'NamedNode' ? endpoint.object.value : null,
      }
    }
  }
  if (target.termType === 'NamedNode') return { iri: target.value }
  return { unread: true }
}

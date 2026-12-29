import type { HttpClient } from '../http/client'
import type { DocumentLoader } from '../rdf/document-loader'
import { quadsFromJsonLd } from '../rdf/ingest'
import { createSessionGraph } from '../rdf/session-graph'
import { GRAPHS } from '../rdf/terms'

import { readResultSet, resultSetSubject, variablesInDocumentOrder } from './result-set'
import type { QueryRows } from './results'

/**
 * Remote execution (design D7's T3 branch).
 *
 * The endpoint holds the ontology, so it answers what a local engine over materialised collections
 * cannot: subclass closure, and questions whose scope is wider than any one collection.
 *
 * **It does not remove the completeness gate.** This docstring used to say that it did — "a server
 * aggregating over its own store is aggregating over all of it, and there is nothing for this client
 * to prove". That is true of the endpoint and false of the question. It aggregates over all of *its
 * own store*, which is not all of the API's data: this deployment advertised a live, probe-answering
 * endpoint holding 10 contacts while the collection declared 3,467, and the query returned a
 * confident wrong number without erroring. `sync.ts` is the gate that replaced the assumption, and it
 * runs before anything here is believed.
 *
 * **The term gate still runs first.** That is the point design D7 makes most insistently: an
 * undeclared predicate sent to a live endpoint does not error, it matches nothing and returns zero
 * rows, and zero rows reported as an answer is the failure the gate exists to eliminate. Remote is
 * where the failure is *quietest*, not where it is absent.
 */

/** The standard result serialisation. Asking for it by name is what makes the response parseable. */
const RESULTS_JSON = 'application/sparql-results+json'

/**
 * A result set as JSON-LD, the house syntax, where the endpoint serves it (read-json-ld-result-sets,
 * design D1). Asked for first; the standard format second, because a standard endpoint does not serve
 * JSON-LD for a `SELECT` and this client is generic.
 */
const LD_JSON = 'application/ld+json'
export const RESULTS_ACCEPT = `${LD_JSON}, ${RESULTS_JSON};q=0.9`

interface SparqlBinding {
  readonly type: string
  readonly value: string
}

interface SparqlResults {
  readonly head?: { readonly vars?: readonly string[] }
  readonly results?: { readonly bindings?: readonly Record<string, SparqlBinding>[] }
  readonly boolean?: boolean
}

export interface RemoteFailure {
  readonly failed: true
  readonly reason: string
}

export function isRemoteFailure(result: QueryRows | RemoteFailure): result is RemoteFailure {
  return 'failed' in result
}

/**
 * Send a query to the advertised endpoint.
 *
 * Sent as a form-encoded POST rather than a query-string GET: a materialisation-scale query is longer
 * than a URL length that no specification fixes, and the failure mode of exceeding one is a 414 from
 * a proxy nobody controls.
 */
export async function runRemotely(
  query: string,
  endpoint: string,
  http: HttpClient,
  loader: DocumentLoader,
): Promise<QueryRows | RemoteFailure> {
  let response
  try {
    response = await http.request(endpoint, {
      method: 'POST',
      body: `query=${encodeURIComponent(query)}`,
      contentType: 'application/x-www-form-urlencoded',
      accept: RESULTS_ACCEPT,
    })
  } catch (cause) {
    return {
      failed: true,
      reason:
        `The SPARQL endpoint at <${endpoint}> could not be reached: ` +
        `${cause instanceof Error ? cause.message : String(cause)}`,
    }
  }

  if (!response.ok) {
    /*
     * Reported, never retried locally without saying so.
     *
     * Falling back silently would mean two runs of the same query answering from different data —
     * the endpoint's whole dataset, or this client's materialised subset — with nothing in the
     * result to say which.
     */
    return {
      failed: true,
      reason:
        `The SPARQL endpoint at <${endpoint}> answered ${response.status}. ` +
        `${response.body.slice(0, 300)}`,
    }
  }

  const type = mediaType(response.contentType)
  const unreadable = (why = ''): RemoteFailure => ({
    failed: true,
    reason:
      `The SPARQL endpoint at <${endpoint}> answered ${response.status} with an answer this client ` +
      `could not read as ${LD_JSON} or ${RESULTS_JSON}${why}. Content-Type was ` +
      `${response.contentType ?? 'absent'}.`,
  })

  if (type === LD_JSON) {
    try {
      return await readJsonLd(response.body, response.url || endpoint, loader)
    } catch (cause) {
      return unreadable(`: ${cause instanceof Error ? cause.message : String(cause)}`)
    }
  }
  /*
   * Any other type is read as SPARQL results JSON, as it was before JSON-LD was asked for: an endpoint
   * that labels the standard body `application/json`, or sends no type, answers as it always did. A body
   * that is not SPARQL results JSON is not read as zero rows: an endpoint that writes the JSON-LD it was
   * asked for with a generic JSON writer labels it `application/json`, so it is read as JSON-LD, and is
   * unreadable when it holds no result set either.
   */
  let parsed: unknown
  try {
    parsed = JSON.parse(response.body)
  } catch {
    return unreadable()
  }
  if (!isSparqlResults(parsed)) {
    try {
      return await readJsonLd(response.body, response.url || endpoint, loader)
    } catch (cause) {
      return unreadable(`: ${cause instanceof Error ? cause.message : String(cause)}`)
    }
  }

  if (typeof parsed.boolean === 'boolean') {
    return { variables: ['result'], rows: [{ result: String(parsed.boolean) }], truncated: false }
  }

  const variables = parsed.head?.vars ?? []
  const rows = (parsed.results?.bindings ?? []).map((binding) => {
    const row: Record<string, string> = {}
    for (const [name, term] of Object.entries(binding)) row[name] = term.value
    return row
  })

  return { variables: [...variables], rows, truncated: false }
}

/**
 * Whether a parsed body is SPARQL results JSON: an object with a boolean `boolean`, or a `head` object
 * and, where present, a `results` object whose `bindings` is an array.
 */
function isSparqlResults(parsed: unknown): parsed is SparqlResults {
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return false
  const candidate = parsed as Record<string, unknown>
  if (typeof candidate['boolean'] === 'boolean') return true
  const isObject = (value: unknown) => typeof value === 'object' && value !== null && !Array.isArray(value)
  if (!isObject(candidate['head'])) return false
  const results = candidate['results']
  if (results === undefined) return true
  return isObject(results) && Array.isArray((results as Record<string, unknown>)['bindings'])
}

/** The media type of a `Content-Type`, without its parameters. */
function mediaType(contentType: string | null): string {
  return (contentType ?? '').split(';')[0]?.trim().toLowerCase() ?? ''
}

/**
 * An answer served as JSON-LD, read as an `rs:ResultSet` (read-json-ld-result-sets, design D1).
 *
 * Into a graph of its own, never the session's store: rows are an answer, not resources, and the store
 * has no use for them. An ASK reads as the same one-row `result` the standard format gives, so the rows
 * shown do not depend on which format the endpoint chose. A document holding no result set throws, and
 * the caller reports it as unreadable.
 */
async function readJsonLd(body: string, sourceUrl: string, loader: DocumentLoader): Promise<QueryRows> {
  const document: unknown = JSON.parse(body)
  const answer = createSessionGraph()
  answer.ingestDocument(await quadsFromJsonLd(document, loader, sourceUrl), GRAPHS.data)

  const subject = resultSetSubject(answer)
  const read = subject === null ? null : readResultSet(answer, subject, await variablesInDocumentOrder(document, loader, sourceUrl))
  if (read === null) throw new Error('it holds no rs:ResultSet')

  const [boolean] = read.answers
  if (boolean !== undefined && read.variables.length === 0 && read.rows.length === 0) {
    return { variables: ['result'], rows: [{ result: String(boolean) }], truncated: false }
  }
  return { variables: read.variables, rows: read.rows, truncated: false, next: read.next }
}

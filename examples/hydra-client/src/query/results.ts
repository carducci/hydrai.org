import { ENVELOPE } from '../project/tools'
import { HYDRAI } from '../rdf/terms'
import type { CapabilityModel } from '../vocab/capability'

import { QUERY_TOOL_NAME } from './tool'

/**
 * Query results, and how much of one reaches the model.
 *
 * The spec's rule is that retrieved data stays in the client and only answers derived from it reach
 * the model's context. An aggregate honours that by construction — one row. A `SELECT ?x WHERE { … }`
 * over a materialised collection does not, and would put the whole collection in the context by the
 * back door, undoing the reason it was held outside it.
 *
 * So rows are disclosed under a budget, the same shape as a collection listing: show some, and always
 * say how many were not shown. A budget that truncates silently would be the cap this client replaced.
 */

/**
 * The next page a result set's `hydra:next` describes (read-json-ld-result-sets, design D2).
 *
 * An IRI to read with `follow`, or a query to send with `sparql` as it is, over the endpoint the server
 * named for it (`null` when it named none). `unread` is any other shape: there are more rows, and the
 * server said so, but not in a way this client reads. A server-provided value, so untrusted: shown to
 * the model, never sent by the client itself.
 */
export type NextPage =
  | { readonly iri: string }
  | { readonly query: string; readonly endpoint: string | null }
  | { readonly unread: true }

export interface QueryRows {
  readonly variables: readonly string[]
  readonly rows: readonly Record<string, string>[]
  /** Whether `rows` is all of them. Set by the renderer, never by an engine. */
  readonly truncated: boolean
  /** The next page the answer describes, where it describes one. */
  readonly next?: NextPage | null
}

/** What the rows are shown with, beyond the rows themselves. */
export interface RowsContext {
  /** Rows listed before the rest are counted rather than listed. */
  readonly disclose?: number
  /** The endpoint `sparql` sends to in this session; a next query over any other is not offered. */
  readonly endpoint?: string | null
  /** Whether the API declares an operation that takes a `hydrai:NamedQuery`; see {@link storesQueries}. */
  readonly storesQueries?: boolean
}

/**
 * Whether the API declares an operation that takes a `hydrai:NamedQuery` (design D3). Read over the
 * capability model, so an API that declares none never hears of publishing a query.
 */
export function storesQueries(model: CapabilityModel): boolean {
  return model.classes.some((cls) => cls.operations.some((operation) => operation.expects === HYDRAI.NamedQuery))
}

/** Rows shown to the model before the rest are counted rather than listed. */
export const DEFAULT_ROW_DISCLOSURE = 50

/**
 * A fence no run of backticks in `text` can close, so a query is shown character for character.
 */
function fenced(text: string, language: string): string {
  const longest = Math.max(2, ...(text.match(/`+/g) ?? []).map((run) => run.length))
  const fence = '`'.repeat(longest + 1)
  return `${fence}${language}\n${text}\n${fence}`
}

/**
 * What the answer says of its next page, as the server described it (design D2), or `null` when it
 * describes none. A query is offered only over the session's own endpoint: `sparql` sends nowhere else.
 */
export function renderNext(next: NextPage | null | undefined, endpoint: string | null = null): string | null {
  if (!next) return null
  if ('iri' in next) {
    return `More rows follow. Next page: <${next.iri}> — read it with ${ENVELOPE.follow}.`
  }
  if ('query' in next && next.endpoint !== null && next.endpoint === endpoint) {
    return [
      `More rows follow. For the next page, send this query to ${QUERY_TOOL_NAME} exactly as it is:`,
      '',
      fenced(next.query, 'sparql'),
    ].join('\n')
  }
  if ('query' in next && next.endpoint !== null) {
    return (
      `More rows follow at <${next.endpoint}>, but the server describes no way to them that this ` +
      `client reads: ${QUERY_TOOL_NAME} sends queries only to ` +
      `${endpoint === null ? 'an endpoint that answered, and none did this session' : `<${endpoint}>`}.`
    )
  }
  return 'More rows follow, but the server describes no way to them that this client reads.'
}

/** One cell, short enough that a long literal cannot crowd out the answer. */
function cell(value: string | undefined, limit = 120): string {
  if (value === undefined) return ''
  const flattened = value.replace(/\s+/g, ' ')
  const short = flattened.length > limit ? `${flattened.slice(0, limit - 1)}…` : flattened
  // A bar separates cells, so it is escaped as a Markdown table escapes it, with any backslashes before it.
  return short.replace(/(\\*)\|/g, '$1$1\\|')
}

export function renderRows(result: QueryRows, context: RowsContext = {}): string {
  const disclose = context.disclose ?? DEFAULT_ROW_DISCLOSURE
  const next = renderNext(result.next, context.endpoint ?? null)
  if (result.rows.length === 0) {
    const empty =
      'The query ran and matched nothing. Every term in it is declared by this API, so this is an ' +
      'empty result rather than a mistyped one — the data held does not satisfy the pattern.'
    return next === null ? empty : `${empty}\n\n${next}`
  }

  const shown = result.rows.slice(0, disclose)
  const total = result.rows.length
  const cut = total > shown.length
  const header = result.variables.join(' | ')
  const lines = [
    cut ? `Rows 1–${shown.length} of ${total}.` : `${total} row${total === 1 ? '' : 's'}.`,
    '',
    header,
    result.variables.map((name) => '-'.repeat(Math.max(3, name.length))).join('-|-'),
  ]

  for (const row of shown) {
    lines.push(result.variables.map((name) => cell(row[name])).join(' | '))
  }

  /*
   * The client's own cut, said truthfully (design D3): the rows not listed are not held anywhere the
   * model can reach, so the ways on are advice about the query, not an affordance. It comes before a
   * next page, which would skip the rows not listed.
   */
  if (cut) {
    lines.push(
      '',
      `Rows ${shown.length + 1}–${total} are not listed. For a figure over all of them, ask for an ` +
        `aggregate. For the rows themselves, send the query again with an ORDER BY, a LIMIT of at most ` +
        `${disclose} and an OFFSET.` +
        (context.storesQueries
          ? ' This API also stores queries: publish this one, and its result comes in pages to follow.'
          : ''),
    )
  }
  if (next !== null) lines.push('', next)

  return lines.join('\n')
}

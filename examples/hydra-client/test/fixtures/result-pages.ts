/**
 * Pages of a result set, each with the `hydra:next` a server may give it (read-json-ld-result-sets).
 *
 * The shapes Mago's stories fix (carducci/MagoTech, `page-stored-query-results` and
 * `sparql-json-ld-results`): a stored query's result page names its next page by IRI; an ad hoc
 * query's answer names the query for its next page, with the endpoint it runs against. The other two
 * are what the client must not mistake for either: a query over another endpoint, and an empty node.
 */

export const RS_CONTEXT = {
  rs: 'http://www.w3.org/2001/sw/DataAccess/tests/result-set#',
  hydra: 'http://www.w3.org/ns/hydra/core#',
  hydrai: 'https://hydrai.org/ns/agent#',
  xsd: 'http://www.w3.org/2001/XMLSchema#',
}

/** The query whose next page is offered: line breaks, indentation and a backtick run, kept as they are. */
export const NEXT_QUERY = [
  'PREFIX lend: <https://lending.example/ns#>',
  'SELECT ?item ?n',
  'WHERE {',
  '  ?item lend:heading ?n .',
  '\tFILTER(?n != "``")',
  '}',
  'ORDER BY ?item',
  'LIMIT 50',
  'OFFSET 50',
].join('\n')

/** `count` solutions, one variable, indexed from 1, items under `base`. */
function page(base: string, count: number, extra: Record<string, unknown>, id?: string): Record<string, unknown> {
  return {
    '@context': RS_CONTEXT,
    ...(id === undefined ? {} : { '@id': id }),
    '@type': 'rs:ResultSet',
    'rs:resultVariable': ['item'],
    'rs:solution': Array.from({ length: count }, (_, index) => ({
      'rs:index': index + 1,
      'rs:binding': [{ 'rs:variable': 'item', 'rs:value': { '@id': `${base}/items/${index + 1}` } }],
    })),
    ...extra,
  }
}

/** A stored query's result, page 1 of 50 rows, naming page 2 by IRI. */
export function pageWithIriNext(result: string, base: string): Record<string, unknown> {
  return page(base, 50, { 'hydra:next': { '@id': `${result}/Page/2` } }, `${result}/Page/1`)
}

/** An ad hoc query's answer of 50 rows, naming the query for its next page over `endpoint`. */
export function pageWithQueryNext(base: string, endpoint: string, count = 50): Record<string, unknown> {
  return page(base, count, {
    'hydra:next': { 'hydrai:queryText': NEXT_QUERY, 'hydrai:overEndpoint': { '@id': endpoint } },
  })
}

/** The same, over an endpoint that is not the session's. */
export function pageWithForeignNext(base: string): Record<string, unknown> {
  return pageWithQueryNext(base, 'https://elsewhere.example/sparql')
}

/** 50 rows and a `hydra:next` that is an empty node: more rows, and no way to them. */
export function pageWithEmptyNext(base: string): Record<string, unknown> {
  return page(base, 50, { 'hydra:next': {} })
}

/** 60 rows and no next page: the client's own cut, and nothing else. */
export function sixtyRows(base: string, id?: string): Record<string, unknown> {
  return page(base, 60, {}, id)
}

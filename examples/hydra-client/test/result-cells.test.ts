import { marked, type Tokens } from 'marked'
import { expect, it } from 'vitest'

import { renderRows } from '../src/query/results'

/** The separator between cells is ' | ', so a value that holds one must not read as two cells. */
it('keeps a value holding " | " in its own cell', () => {
  const table = renderRows({ variables: ['name', 'city'], rows: [{ name: 'Smith | Jones Ltd', city: 'London' }], truncated: false })
  expect(table.split('\n').at(-1)?.split(' | ')).toEqual(['Smith \\| Jones Ltd', 'London'])
})

/** However many backslashes come before the bar, and wherever it is, the value reads back whole. */
it.each(['a|b', 'a\\|b', 'a\\\\|b', 'a\\\\\\|b', '|', '\\|', 'a|', 'a||b\\|'])('reads %s back whole from one cell', (name) => {
  const table = renderRows({ variables: ['name', 'city'], rows: [{ name, city: 'London' }], truncated: false })
  const parsed = marked.lexer(table).find((token): token is Tokens.Table => token.type === 'table')
  const cells = parsed?.rows[0]?.map((cell) => cell.tokens.map((token) => ('text' in token ? token.text : token.raw)).join(''))
  expect(cells).toEqual([name, 'London'])
})

it('leaves a backslash that is not before a bar as it is', () => {
  const table = renderRows({ variables: ['path'], rows: [{ path: 'C:\\data\\' }], truncated: false })
  expect(table.split('\n').at(-1)).toBe('C:\\data\\')
})

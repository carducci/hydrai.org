import { marked, type Tokens } from 'marked'
import { expect, it } from 'vitest'

import { renderRows } from '../src/query/results'

/**
 * Review 1 of PR 20: the cell escapes a bar as a Markdown table does, so read the table as the client's
 * own Markdown renderer reads it (`src/ui/render-markdown.ts`, `marked`'s GFM tables). A backslash the
 * value already holds before a bar is left as it is, so `\|` becomes `\\|`: an escaped backslash, then a
 * bar that separates cells. The value splits in two and pushes the next column out of the row.
 */
it('keeps a value holding a backslash before a bar in its own cell when the table is read as Markdown', () => {
  const table = renderRows({ variables: ['name', 'city'], rows: [{ name: 'Smith \\| Jones Ltd', city: 'London' }], truncated: false })
  const parsed = marked.lexer(table).find((token): token is Tokens.Table => token.type === 'table')
  expect(parsed?.rows[0]?.map((cell) => cell.text).at(1)).toBe('London')
})

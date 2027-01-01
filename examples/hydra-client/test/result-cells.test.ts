import { expect, it } from 'vitest'

import { renderRows } from '../src/query/results'

/** The separator between cells is ' | ', so a value that holds one must not read as two cells. */
it('keeps a value holding " | " in its own cell', () => {
  const table = renderRows({ variables: ['name', 'city'], rows: [{ name: 'Smith | Jones Ltd', city: 'London' }], truncated: false })
  expect(table.split('\n').at(-1)?.split(' | ')).toEqual(['Smith \\| Jones Ltd', 'London'])
})

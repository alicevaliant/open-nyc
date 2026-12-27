import assert from 'node:assert/strict'
import test from 'node:test'
import { census } from '../scripts/cells.js'
import { side } from '../src/detail-cells.js'

test('subdividing negative cells preserves every inventory with one owner at seams', () => {
  const a = -side,
    b = -side - 0.01
  const survey = {
    index: { base: 'part' },
    assets: new Map([
      [
        'part',
        JSON.stringify({
          signs: [[a, b]],
          hydrants: [[b, b]],
          curbs: [
            [
              [a - 4, b],
              [a + 4, b],
            ],
          ],
        }),
      ],
    ]),
  }
  const rows = (d) => census([[1, 1000000000, 0, 0, 0, 0, 0, -512, -512]], survey, [[b, 0, a, 6]], d)
  const base = rows(1)
  assert.equal(base.find((r) => r.shops).cell, '-1,-2')
  for (const d of [2, 4, 8]) {
    const detail = rows(d)
    assert.equal(detail.find((r) => r.shops).cell, `-1,-2/${d}:0.${d - 1}`)
    for (const root of base)
      for (const k of ['buildings', 'shops', 'hydrants', 'curbMeters', 'trees'])
        assert.equal(
          detail.filter((r) => r.cell.startsWith(root.cell + '/')).reduce((sum, r) => sum + r[k], 0),
          root[k],
        )
  }
  assert.throws(() => rows(3))
})

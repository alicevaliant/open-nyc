import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Batch } from '../../../src/tiles.js'
import { TILE } from '../../../src/geo.js'
import { studiesFor } from '../../../src/study.js'
import { indexSurface } from '../../../src/surfaces.js'
import spec from '../../../surveys/1015386.json' with { type: 'json' }

test('21 West 16th: exact lot, recessed sashes, stoop and stepped roof', () => {
  const feature = { id: 33574330, extent: 4096 }
  const ring = [[1815, -5934], [1800, -5942], [1823, -5983], [1838, -5975], [1815, -5934]]
    .map(([x, y]) => ({ x, y: y + 8192 }))
  const select = studiesFor('4824,6158')
  const mesh = new Batch()
  select(feature, [ring], spec.bin)(mesh)
  ring[2].x++
  assert.equal(select(feature, [ring], spec.bin), undefined)
  const { position, detail, index } = mesh.pack()
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length > 0 && index.length <= 36000)
  const panes = []
  for (let i = 0; i < position.length; i += 3) {
    const x = position[i] - 1800 * TILE / 4096, z = position[i + 2] + 5942 * TILE / 4096
    const p = [(15 * x + 8 * z) / 17, position[i + 1] + 0.68, (15 * z - 8 * x) / 17]
    position.set(p, i)
    if (detail[i + 2] > 9.125) panes.push(p)
  }
  for (const [l, sill] of [[0.67, 2.28], [2.99, 2.28], [0.77, 6.98], [3.13, 6.98], [5.64, 6.98], [0.93, 10.96], [3.21, 10.96], [5.73, 10.96]]) {
    assert.ok(panes.some(([x, y, z]) => Math.hypot(x - l, y - sill, z + 0.13) < 0.003))
  }
  const top = indexSurface(position, index)
  for (const [d, height] of [[1, 15.203], [10.49, 16.893], [15, 16.397], [16, 11.057], [20, 10.607]]) {
    assert.ok(Math.abs(top(4, -d) - height) < 0.008)
  }
  for (let i = 0; i < 11; i++) {
    assert.ok(Math.abs(top(6, 0.67 + i * 0.255) - 1.99 * (11 - i) / 11) < 0.005)
  }
})

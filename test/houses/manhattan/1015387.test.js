import assert from 'node:assert/strict'
import test from 'node:test'
import { TILE } from '../../../src/geo.js'
import { Batch } from '../../../src/tiles.js'
import { studiesFor } from '../../../src/study.js'
import { indexSurface } from '../../../src/surfaces.js'
import spec from '../../../surveys/1015387.json' with { type: 'json' }

test('19 West 16th: straight three-bay front, right stoop and stepped roof', () => {
  const match = studiesFor('4824,6158')
  const feature = { id: 33574330, extent: 4096 }
  const rings = [[[1830, -5926], [1815, -5934], [1838, -5975], [1852, -5967], [1830, -5926]]
    .map(([x, z]) => ({ x, y: z + 8192 }))]
  assert.equal(match(feature, rings, 1015388), undefined)
  const batch = new Batch()
  match(feature, rings, spec.bin)(batch)
  const { position, detail, index } = batch.pack()
  assert.ok(index.length <= 36000 && position.every(Number.isFinite) && detail.every(Number.isFinite))
  const jambs = []
  for (let i = 0; i < position.length; i += 3) {
    const dx = position[i] - 1815 * TILE / 4096, dz = position[i + 2] + 5934 * TILE / 4096
    const x = (dx * 15 + dz * 8) / 17, z = (dz * 15 - dx * 8) / 17, y = position[i + 1] + 0.68
    position.set([x, y, z], i)
    if (detail[i + 2] > 9.125) jambs.push([x, y, z])
  }
  assert.equal(jambs.length, 32)
  for (const [height, xs] of [[2.93, [0.68, 3.1]], [7.12, [0.62, 3.07, 5.66]], [11.02, [0.62, 3.07, 5.66]]])
    for (const left of xs)
      assert.ok(jambs.some(([x, y, z]) => Math.hypot(x - left, y - height, z + 0.14) < 0.002))
  const top = indexSurface(position, index)
  for (const [d, y] of [[1, 15.132], [10, 16.757], [15, 16.255], [16, 10.931], [20, 10.493]])
    assert.ok(Math.abs(top(3, -d) - y) < 0.01)
  for (let i = 0; i < 10; i++)
    assert.ok(Math.abs(top(6, 0.9 + i * 0.25) - (10 - i) * 0.176) < 0.001)
  assert.equal(top(6, 3.4, -2), -2)
})

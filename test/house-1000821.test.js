import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Triangle } from 'three'
import { TILE } from '../src/geo.js'
import { indexSurface } from '../src/surfaces.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1000821.json' with { type: 'json' }

const file = new URL('../public/harbor/14-4823-6160.gz', import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor('4823,6160')
const feature = id => [...features(tile.building)].find(f => f.id === id)
const tower = feature(2761970022)
const rings = tower.loadGeometry()
const batch = new Batch()
match(tower, rings, 1000821)(batch)
const { position, detail, index } = batch.pack()

test('55 Broad selects the tower only; valid packed geometry within budget', () => {
  for (const id of [2761969972, 2761970002]) {
    const part = feature(id)
    assert.equal(match(part, part.loadGeometry(), 1000821), undefined)
  }
  assert.equal(match(tower, rings, 0), undefined)
  assert.equal(match(tower, [rings[0].slice(1)], 1000821), undefined)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length > 0 && index.length <= 36000)
  const tri = new Triangle()
  for (let i = 0; i < index.length; i += 3) {
    tri.a.fromArray(position, 3 * index[i])
    tri.b.fromArray(position, 3 * index[i + 1])
    tri.c.fromArray(position, 3 * index[i + 2])
    assert.ok(tri.getArea() > 1e-9)
  }
})

const unit = TILE / 4096
const [x0, z0] = spec.ring[0].map(t => t * unit)
function basis(i) {
  const [x, z] = spec.ring[i].map(t => t * unit)
  const w = Math.hypot(x - x0, z - z0)
  return [(x - x0) / w, (z - z0) / w]
}

test('55 Broad: steps across the low deck, central raised roof and outer screen', () => {
  const [u, v] = basis(1)
  const sample = indexSurface(position, index)
  const roof = (x, d) => sample(x0 + x * u + d * v, z0 + x * v - d * u) + 0.68
  for (const [x, d, y] of [[7, 16, 115.51], [38, 10, 118.8], [24, 12, 122.21], [9, 7, 124.05], [23, -0.1, 124.14]])
    assert.ok(Math.abs(roof(x, d) - y) < 0.002)
  assert.equal(roof(30, 23), -Infinity)
  assert.equal(roof(20, -3), -Infinity)
})

test('55 Broad: both packed window fields project to the photographed sill marks', () => {
  for (const [end, field, count] of [[1, spec.fit.beaver, 27], [7, spec.fit.broad, 17]]) {
    const [u, v] = basis(end)
    const glass = []
    for (let i = 0; i < position.length; i += 3) {
      if (detail[i + 2] !== 9.375) continue
      const x = position[i] - x0, z = position[i + 2] - z0
      if (Math.abs(x * v - z * u) < 0.06) glass.push([x * u + z * v, position[i + 1] + 0.68])
    }
    assert.equal(glass.length, count * 18 * 4)
    glass.sort((a, b) => a[0] - b[0])
    for (const [bay, row, px, py] of field.marks) {
      const strip = glass.slice(72 * bay, 72 * (bay + 1))
      const x = (strip[0][0] + strip.at(-1)[0]) / 2
      const y = strip.map(p => p[1]).sort((a, b) => b - a)[4 * row + 3]
      const [a, b, w] = field.matrix.map(([l, m, n]) => l * x + m * y + n)
      assert.ok(Math.hypot(a / w - px, b / w - py) < 2, `bay ${bay} row ${row}`)
    }
  }
})

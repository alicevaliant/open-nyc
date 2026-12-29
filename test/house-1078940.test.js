import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1078940.json' with { type: 'json' }

const file = new URL('../public/harbor/14-' + spec.tile.join('-') + '.gz', import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
const select = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry()
const matching = rings.filter((r) => select(feature, [r], spec.bin))

test('621 Water Street: only the exact mapped polygon and BIN are registered', () => {
  assert.equal(spec.bin, 1078940)
  assert.equal(matching.length, 1)
  assert.equal(select(feature, matching, spec.bin + 1), undefined)
  const changed = matching[0].map(({ x, y }) => ({ x, y }))
  changed[1].x++
  assert.equal(select(feature, [changed], spec.bin), undefined)
})

const batch = new Batch()
select(feature, matching, spec.bin)(batch)
const { index, position, detail } = batch.pack()
const [a, b] = spec.ring, dx = b[0] - a[0], dz = b[1] - a[1], span = Math.hypot(dx, dz)
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
  points.push(new Vector3((dx * x + dz * z) / span, position[i + 1] + 0.68, (dz * x - dx * z) / span))
}

function hit(x, y, d, down = false) {
  const ray = new Ray(new Vector3(x, y, d), down ? new Vector3(0, -1, 0) : new Vector3(0, 0, 1))
  const p = new Vector3()
  let best
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, p)) continue
    const distance = ray.origin.distanceTo(p)
    if (!best || best.distance > distance) best = { y: p.y, d: p.z, kind: detail[3 * a + 2], distance }
  }
  return best
}

function near(value, expected, epsilon = 0.006) {
  assert.ok(Math.abs(value - expected) < epsilon, `${value} vs ${expected}`)
}
const top = (x, d) => hit(x, 50, d, true)?.y


test('Packed study stays in budget with finite, nondegenerate faces', () => {
  assert.ok(index.length / 3 < 12000)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    const area = tri.getArea()
    assert.ok(area > 1e-9 && Number.isFinite(area), `triangle ${i / 3}`)
  }
})

test('621 Water Street: main deck, parapet and clear space for retained upper and courtyard parts', () => {
  near(top(12, 4), 23.58)
  near(top(16, 31), 23.58)
  near(top(3, 0.1), 24.89)
  near(top(27, 16), 23.58)
  assert.equal(top(6, 9.6), undefined)
  assert.equal(top(14, 20), undefined)
  for (const f of features(tile.building)) {
    if (![3173541440, 3173541452, 2780795850].includes(f.id)) continue
    for (const r of f.loadGeometry()) assert.equal(select(f, [r], spec.bin), undefined)
  }
})

test('621 Water Street: galleries ring the two round ends, with three occupied levels under the canopy', () => {
  for (const depth of [4.12, 31.39]) {
    near(top(-5.1, depth), 18.22)
    for (const level of [14.46, 10.5, 6.48]) near(hit(-5.1, level + 1, depth, true)?.y, level)
  }
  for (const x of [7, 10.62, 17.86]) {
    near(hit(x, 8.31, -3).d, -0.043)
    assert.equal(hit(x, 8.31, -3).kind, 9.375)
  }
  near(hit(7.11, 5.52, -2).d, -0.04)
  assert.equal(hit(7.11, 5.52, -2).kind, 9.25)
})

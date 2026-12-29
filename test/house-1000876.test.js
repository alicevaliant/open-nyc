import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1000876.json' with { type: 'json' }

const file = new URL('../public/harbor/14-' + spec.tile.join('-') + '.gz', import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
const select = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry()
const matching = rings.filter((r) => select(feature, [r], spec.bin))

test('88 Pine Street: only the exact mapped polygon and BIN are registered', () => {
  assert.equal(spec.bin, 1000876)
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
  points.push(new Vector3((dx * x + dz * z) / span, position[i + 1] + 0.9, (dz * x - dx * z) / span))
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
test('88 Pine Street: budget and packed triangle areas', () => {
  assert.ok(index.length > 0 && index.length < 3 * 12000)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})

test('88 Pine Street: seven bays, projecting piers, three recessed lobby lights and uninterrupted corner', () => {
  const step = span * TILE / 4096 / 7
  for (let i = 0; i < 7; i++) {
    const x = (i + 0.36) * step
    near(hit(x, 4.01, -2).d, i > 0 && i < 4 ? -0.06 : 0.36)
    near(hit(x, 8.45, -2).d, -0.05)
    for (const floor of [0, 9, 29]) {
      const ray = hit(x, 10 + floor * 3.655, -2)
      near(ray.d, 0.266)
      near(ray.kind, 9.375)
    }
    if (i > 0) near(hit(i * step, 10, -2).d, -0.14)
  }
})

test('88 Pine Street: blind screen encloses an open service well, raised strip on higher plate', () => {
  for (const [x, d, y] of [[4, 12, 127.1], [17, 12, 127.97], [39, 13, 118.7], [45, 11, 122], [47, 11, 126]]) {
    near(hit(x, 140, d, true).y, y)
  }
  near(hit(3, 124, -2).d, 0.22)
})

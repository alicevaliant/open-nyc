import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/4444054.json' with { type: 'json' }

const batch = new Batch()
const tile = decode(gunzipSync(readFileSync(new URL('../public/harbor/14-4834-6158.gz', import.meta.url))))
const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
const match = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry().filter(r => match(feature, [r], 4444054))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 4444054 + 1), undefined)
match(feature, rings, 4444054)(batch)
const { position, index, detail } = batch.pack()
const [[x0, z0], [x1, z1]] = spec.ring
const length = Math.hypot(x1 - x0, z1 - z0), u = (x1 - x0) / length, v = (z1 - z0) / length
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - x0 * TILE / 4096, z = position[i + 2] - z0 * TILE / 4096
  points.push(new Vector3(u * x + v * z, position[i + 1] + 0.68, v * x - u * z))
}
function hit(x, y, d, dx = 0, dy = 0, dd = 1) {
  const ray = new Ray(new Vector3(x, y, d), new Vector3(dx, dy, dd))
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
function near(value, expected) {
  assert.ok(Math.abs(value - expected) < 0.006, `${value} vs ${expected}`)
}
const top = (x, d) => hit(x, 40, d, 0, -1, 0)?.y

test('4444054: packed survey has finite, nondegenerate triangles', () => {
  assert.ok(index.length < 3000 * 3)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})

test('Fresh Meadows roof screen rises above its inner unit and flat roof', () => {
  near(top(7, 9), 4.075)
  near(top(21.4, 6.2), 6.57)
  near(top(23, 9), 6.06)
  near(top(20, -2), 3.71)
  assert.equal(top(20, -2.6), undefined)
})

test('paired doors, strip glazing, projecting corner glass on both streets', () => {
  for (const x of [20, 21.25]) near(hit(x, 1.65, -3).d, 0.187)
  near(hit(8.44, 2.59, -3).d, 0.133)
  near(hit(8.44, 1.6, -3).d, 0.176)
  near(hit(27.1, 2.41, -3).d, -0.334)
  assert.equal(hit(32, 2.41, 0.75, -1, 0, 0).kind, 9.375)
  near(hit(27.1, 3.85, -3).d, -0.445)
})

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/4442434.json' with { type: 'json' }

const batch = new Batch()
const tile = decode(gunzipSync(readFileSync(new URL('../public/harbor/14-4832-6159.gz', import.meta.url))))
const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
const match = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry().filter(r => match(feature, [r], 4442434))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 4442434 + 1), undefined)
match(feature, rings, 4442434)(batch)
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
const top = (x, d) => hit(x, 80, d, 0, -1, 0)?.y

test('4442434: packed survey has finite, nondegenerate triangles', () => {
  assert.ok(index.length < 12000 * 3)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})

test('4442434: stepped roof, low rear stem, rounded gallery tip and entrance cap', () => {
  near(top(33, 12), 50.87)
  near(top(56, 5), 38.96)
  near(top(36, 32), 9.82)
  near(top(77, -2), 34.45)
  near(top(89, -5.2), 30.35)
  near(top(33, -11), 5.68)
  near(top(33, -16), 6.41)
})

test('4442434: seven projecting gallery floors above the base and a convex central bay', () => {
  for (let j = 0; j < 7; j++) {
    const y = 9.7 + j * 4.11
    near(hit(54, y - .04, -4).d, -2.535)
    assert.equal(hit(51.7, y + 1.36, -4).kind, 9.25)
  }
  const center = hit(33, 16, -7)
  assert.equal(center.kind, 9.25)
  assert.ok(center.d < -3.8)
  assert.ok(hit(39.9, 16, -7).d > -2.6)
})

test('4442434: doors above landing and stairs descending toward Parsons', () => {
  near(hit(30.5, 2.75, -22).d, -16.319)
  near(top(31, -18), 1.39)
  for (let i = 0; i < 8; i++) near(top(31, -19.48 - i * .32), 1.39 - .154 * (i + 1))
  assert.equal(top(31, -22.2), undefined)
})

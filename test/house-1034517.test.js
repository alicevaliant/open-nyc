import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1034517.json' with { type: 'json' }

const batch = new Batch()
const tile = decode(gunzipSync(readFileSync(new URL('../public/harbor/14-4825-6157.gz', import.meta.url))))
const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
const match = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1034517))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 1034517 + 1), undefined)
match(feature, rings, 1034517)(batch)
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
const top = (x, d) => hit(x, 180, d, 0, -1, 0)?.y

test('1034517: packed survey has finite, nondegenerate triangles', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length < 12000 * 3)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})

test('1034517: tower slab, lower service court and separate roof plates', () => {
  const wing = [...features(tile.building)].find(f => f.id === 2597379522)
  for (const ring of wing.loadGeometry()) assert.equal(match(wing, [ring], 1034517), undefined)
  near(top(3, 5), 148.59)
  near(top(3, 14), 144.74)
  near(top(21, 15), 151.53)
  near(top(8, 18), 150.08)
  assert.equal(top(-6, 4), undefined) // the separate lower wing stays generated
})

test('1034517: twenty-eight full strips turn the corner below split slots', () => {
  for (let i = 1; i <= 28; i++) {
    const y = 144.24 - 3.82 * i
    const hitNorth = hit(4.9, y, -3)
    near(hitNorth.kind, 9.375)
    near(hitNorth.d, 0.16)
    near(hit(4.9, y + 1.48, -3).d, 0)
    near(hit(-3, y, 10.21, 1, 0, 0).kind, 9.375)
  }
  near(hit(4.9, 144.24, -3).d, -0.068)
  near(hit(10.75, 144.24, -3).d, 0)
  near(hit(4.9, 33.46, -3).d, -0.068)
})

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1024755.json' with { type: 'json' }

const batch = new Batch()
const tile = decode(gunzipSync(readFileSync(new URL('../public/harbor/14-4824-6157.gz', import.meta.url))))
const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
const match = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1024755))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 1024755 + 1), undefined)
match(feature, rings, 1024755)(batch)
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

test('1024755: packed survey has finite, nondegenerate triangles', () => {
  assert.ok(index.length < 12000 * 3)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})

test('West 47th: stepped parapet, rising cross roof and rear high block', () => {
  near(top(1.2, 0.19), 14.85)
  near(top(4, 0.19), 16.26)
  near(top(6.81, 0.19), 17.74)
  near(top(15.3, 0.19), 18.9)
  near(top(15.3, 9), 20.509)
  near(top(4, 25), 22.08)
  near(top(15.4, 25), 23.84)
  near(top(27, 25), 14.41)
})

test('West 47th: curved screen in relief and supported entrance canopy', () => {
  near(hit(8.5, 9.75, -6).d, -0.41)
  near(hit(12, 10.55, -6).d, -0.413)
  near(hit(12, 10.59, -6).d, -0.42)
  near(hit(15.25, 15.7, -6).d, -0.715)
  // The inner curve must not mask the arch with a flat strip.
  near(hit(15.25, 14.02, -6).d, -0.31)
  near(hit(12, 4.73, -6).d, -3.37)
  near(top(17.2, -3.4), 5.345)
  assert.equal(top(17.2, -3.7), undefined)
  assert.equal(hit(1, 2, -6).kind, 9.375)
})

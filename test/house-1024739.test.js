import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1024739.json' with { type: 'json' }

const batch = new Batch()
const tile = decode(gunzipSync(readFileSync(new URL('../public/harbor/14-4824-6157.gz', import.meta.url))))
const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
const match = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1024739))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 1024739 + 1), undefined)
match(feature, rings, 1024739)(batch)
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

test('1024739: packed survey has finite, nondegenerate triangles', () => {
  assert.ok(index.length < 12000 * 3)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})

test('higher rear loft, east roof, central hip, canopy over sidewalk', () => {
  near(top(9, 8), 25.95)
  near(top(29, 10), 18.73)
  near(top(21, 15), 20.72)
  near(top(18, 3), 20.645)
  near(top(32, -3), 5)
  assert.equal(top(32, -3.7), undefined)
})

test('five divided fanlights over the iron balcony; lower glazing and canopy', () => {
  for (let i = 0; i < 5; i++) {
    const x = 9.6 + i * 4.5
    assert.equal(hit(x + 0.32, 11.82, -5).kind, 9.375)
    near(hit(x + 0.32, 11.82, -5).d, -0.475)
    near(hit(x + 0.32, 7.47, -5).d, -1.52)
    near(hit(x + 2.25, 12, -5).d, -0.86)
  }
  assert.equal(hit(34.45, 1.5, -5).kind, 9.25)
  near(hit(34.45, 4.96, -5).d, -3.56)
})

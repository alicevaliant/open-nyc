import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/4015673.json' with { type: 'json' }

const batch = new Batch()
const tile = decode(gunzipSync(readFileSync(new URL('../public/harbor/14-4828-6156.gz', import.meta.url))))
const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
const match = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry().filter(r => match(feature, [r], 4015673))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 4015673 + 1), undefined)
match(feature, rings, 4015673)(batch)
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
const top = (x, d) => hit(x, 70, d, 0, -1, 0)?.y

test('4015673: packed survey has finite, nondegenerate triangles', () => {
  assert.ok(index.length < 12000 * 3)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})

test('Steinway: four narrow round-headed sashes, two lower tower windows and the wing entrance', () => {
  for (const x of [1.8, 2.75, 3.7, 4.65]) {
    assert.equal(hit(x, 13.91, -1).kind, 9.375)
    assert.equal(hit(x + 0.23, 13.96, -1).kind, 0)
  }
  for (const h of [7.56, 10.3]) near(hit(3, h, -1).d, 0.239)
  assert.equal(hit(6.55, 0.71, -1).kind, 9.25)
  near(hit(10.85, 5.5, -1).d, 2.389)
})

test('Steinway: cap, tower deck, unequal wings and crossed ridges', () => {
  near(top(3, 3), 18.79)
  near(top(1, 0.5), 15.31)
  near(top(-5, 5), 5.54)
  near(top(9.5, 4), 8.62)
  near(top(-4, 11.07), 12.33)
  near(top(2.13, 16), 12.22)
  near(top(2, 21), 5.02)
})

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1030262.json' with { type: 'json' }

const batch = new Batch()
const tile = decode(gunzipSync(readFileSync(new URL('../public/harbor/14-4825-6155.gz', import.meta.url))))
const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
const match = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1030262))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 1030262 + 1), undefined)
match(feature, rings, 1030262)(batch)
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

test('1030262: packed survey has finite, nondegenerate triangles', () => {
  assert.ok(index.length < 12000 * 3)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})

test('140 West 79th: open side courts and stepped roof above both terraces', () => {
  for (const x of [2.6, 21.1]) {
    near(top(x, 0.92), 43.04)
    near(top(x, 23.6), 43.04)
    assert.equal(top(x, 13), undefined)
  }
  near(top(3, 3), 45.99)
  near(top(20, 3), 43.04)
  near(top(10.4, 6), 43.04)
  near(top(11, 10), 48.64)
  near(top(11, 19), 51.86)
})

test('140 West 79th: masonry returns, multi-light sash, iron rail and barrel canopy', () => {
  const front = (x, y) => hit(x, y, -6)
  near(front(14.73, 2).d, -0.17)
  near(front(14.95, 2).d, -0.048)
  assert.equal(front(14.95, 2).kind, 9.375)
  near(front(15.3, 6.24).d, -0.766)
  near(front(16.5, 3.79).d, -0.62)
  near(front(11.96, 3.32).d, -4.82)
  near(front(11.96, 4.43).d, -0.488)
  near(top(11.96, -3), 3.7)
  near(top(12.5, -4.83) ?? -1, -1)
})

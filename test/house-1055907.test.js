import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1055907.json' with { type: 'json' }

const [tx, ty] = spec.tile
const file = new URL(`../public/harbor/14-${tx}-${ty}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
const match = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry().filter((ring) => match(feature, [ring], 1055907))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1055907)(m)
const { position, index, detail } = m.pack()
const [[a, b], [c, d]] = spec.ring
const length = Math.hypot(c - a, d - b)
const u = (c - a) / length, v = (d - b) / length
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a * TILE / 4096, z = position[i + 2] - b * TILE / 4096
  points.push(new Vector3(x * u + z * v, position[i + 1] + 0.68, x * v - z * u))
}

function hit(from, direction) {
  const ray = new Ray(new Vector3(...from), new Vector3(...direction))
  let nearest = Infinity, result
  const p = new Vector3()
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, p)) continue
    const dist = ray.origin.distanceTo(p)
    if (dist < nearest) {
      nearest = dist
      result = { x: p.x, y: p.y, depth: p.z, kind: detail[3 * a + 2] }
    }
  }
  return result
}
const front = (x, h) => hit([x, h, -4], [0, 0, 1])
const top = (x, z) => hit([x, 50, z], [0, -1, 0])
function near(actual, target, tolerance = 0.003) {
  assert.ok(Math.abs(actual - target) < tolerance, `${actual} vs ${target}`)
}

test('1055907: packed relief stays on its lot and within the detail budget', () => {
  assert.ok(index.length / 3 < 12000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (const p of points) if (p.y < 3.5) assert.ok(p.z > -0.85)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9)
  }
})

test('Trinity: restore oblique photo framing across both depth planes', () => {
  const { projection, marks } = spec.sources[0]
  for (const [x, h, d, u, v] of marks) {
    const [a, b, c] = projection.map(([i, j, k, l]) => x * i + h * j + d * k + l)
    assert.ok(Math.hypot(u - a / c, v - b / c) < 7)
  }
})

test('Trinity: steep nave, dropped aisles and copper tip rise above the original map height', () => {
  for (const [x, h] of [[2.2, 10.546], [5, 14.54], [8.99, 19.21], [12.4, 15.21], [15, 10.7]]) {
    near(top(x, 24.2).y, h, 0.03)
  }
  near(top(16.2, 8).y, 13.25)
  near(top(2.35, 5.6).y, 47.15, 0.01)
  // At the middle of an octagon facet, not on a raised rib.
  near(top(2.81, 4.49).y, 36.26, 0.27)
  assert.equal(top(0, 19), undefined)
})

test('Trinity: boarded great arch, paired lights, pinnacles and shelter', () => {
  near(front(9.54, 10).depth, 3.04)
  near(front(9.5, 15.33).depth, 2.8)
  for (const x of [14.08, 15.92]) {
    near(front(x, 9.36).depth, 2.99)
    assert.ok(front(x, 9.36).kind > 9.125)
  }
  near(top(13.13, 2.69).y, 19.33)
  near(top(17.75, 2.69).y, 19.95)
  near(top(9.1, -0.35).y, 4.26)
  near(front(10, 4.56).depth, -1.35)
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Matrix3, Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1083910.json' with { type: 'json' }

const [tx, ty] = spec.tile
const file = new URL(`../public/harbor/14-${tx}-${ty}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
const match = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry().filter((ring) => match(feature, [ring], 1083910))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1083910)(m)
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

test('1083910: packed relief stays on its lot and within the detail budget', () => {
  assert.ok(index.length / 3 < 12000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (const p of points) if (p.y < 2) assert.ok(p.z > -0.17)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9)
  }
})

// Fit the four wall corners, then check marks not used for the transform.
test('1083910: visible opening marks reproject within 6 pixels on the front plane', () => {
  const { frontControlsPx, marks } = spec.sources[0]
  const [a, b, c, d] = frontControlsPx.map(([x, y]) => new Vector3(x, y, 1))
  const scale = c.applyMatrix3(new Matrix3().set(b.x, d.x, a.x, b.y, d.y, a.y, 1, 1, 1).invert())
  a.multiplyScalar(-scale.z)
  b.multiplyScalar(scale.x).sub(a)
  d.multiplyScalar(scale.y).sub(a)
  for (const [x, h, px, py] of marks) {
    const p = a.clone().addScaledVector(b, x / (length * TILE / 4096)).addScaledVector(d, 1 - h / spec.fit.crown)
    const error = Math.hypot(p.x / p.z - px, p.y / p.z - py)
    assert.ok(error < 6, `missed ${px}, ${py} by ${error} pixels`)
  }
})

test('East 76th: three classroom banks, isolated pair and offset recessed lobby', () => {
  for (const y of [2.5, 6.1, 9.5]) {
    for (const x of [7.5, 10.6]) near(front(x, y).depth, 0.236)
    near(front(1.1, y).depth, y < 9 ? 0.236 : 0)
  }
  near(front(16.31, 1.6).depth, 0.395)
  near(front(19.67, 1.6).depth, 0.106)
  near(front(24.2, 6.1).depth, 0)
  near(front(25.25, 6.1).depth, 0.236)
  near(front(25.25, 9.41).depth, 0.86)
})

test('East 76th: level court, rising street wing and hip at both ends of the high ridge', () => {
  near(top(10, 3).y, 11.7)
  near(top(10, 0.12).y, 12.8)
  near(top(30, 1).y, 14.64)
  near(top(8, 12).y, 16.8)
  near(top(15, 12).y, 15.56)
  near(top(12, 21.85).y, 21.4)
  near(top(12, 18.675).y, 20.1)
  near(top(2.55, 21.85).y, 20.1, 0.055)
  near(top(31.95, 21.85).y, 20.1, 0.055)
  assert.equal(top(20, 28.4), undefined)
})

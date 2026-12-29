import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Matrix3, Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1035420.json' with { type: 'json' }

const [tx, ty] = spec.tile
const file = new URL(`../public/harbor/14-${tx}-${ty}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
const match = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry().filter((ring) => match(feature, [ring], 1035420))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1035420)(m)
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
const top = (x, z) => hit([x, 120, z], [0, -1, 0])
function near(actual, target, tolerance = 0.003) {
  assert.ok(Math.abs(actual - target) < tolerance, `${actual} vs ${target}`)
}

test('1035420: packed relief stays on its lot and within the detail budget', () => {
  assert.ok(index.length / 3 < 12000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (const p of points) if (p.y < 2) assert.ok(p.z > -0.28)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9)
  }
})

// Check front-plane projections against the reading. This is not a test of relief depth.
test('1035420: visible opening marks reproject within 9 pixels on the front plane', () => {
  const { frontControlsPx, marks } = spec.sources[0]
  const [a, b, c, d] = frontControlsPx.map(([x, y]) => new Vector3(x, y, 1))
  const scale = c.applyMatrix3(new Matrix3().set(b.x, d.x, a.x, b.y, d.y, a.y, 1, 1, 1).invert())
  a.multiplyScalar(-scale.z)
  b.multiplyScalar(scale.x).sub(a)
  d.multiplyScalar(scale.y).sub(a)
  for (const [x, h, px, py] of marks) {
    const p = a.clone().addScaledVector(b, x / (length * TILE / 4096)).addScaledVector(d, 1 - h / spec.fit.controlHeight)
    const error = Math.hypot(p.x / p.z - px, p.y / p.z - py)
    assert.ok(error < 9, `missed ${px}, ${py} by ${error} pixels`)
  }
})

test('Madison: wide lights, narrow openings and the high segmental head', () => {
  near(front(3.27, 4.31).depth, 0.33)
  near(front(3.27, 13.04).depth, 0.33)
  near(front(5.27, 13.04).depth, 0)
  near(front(13.06, 15.38).depth, 0.33)
  near(front(14.25, 15.38).depth, -0.22)
  for (const y of [19, 22, 26, 30, 33, 36, 40, 43, 46]) {
    for (let i = 0; i < 20; i++) near(front(1.87 + 2.8 * i, y).depth, 0.206)
  }
})

test('Madison: two end decks, shoulder, forward accents and central stepped crown', () => {
  for (const [x, d, h] of [[1, 3, 48.98], [55.63, 6, 48.98], [8, 3, 56.62],
    [12.63, 1.5, 58.54], [8, 7, 66.72], [15, 8, 73.9], [23, 9, 81.24], [31, 9, 85.72]]) near(top(x, d).y, h)
  assert.equal(top(4, 14.2), undefined)
})

test('East 48th: five openings in the return, not a plain party wall', () => {
  const end = length * TILE / 4096
  for (let i = 0; i < 5; i++) {
    const d = 1.66 + i * 2.404
    const p = hit([end + 3, 25.8, d], [-1, 0, 0])
    near(p.x, end + 0.017*d - 0.206, 0.018)
  }
})

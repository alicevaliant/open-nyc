import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Matrix3, Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1035736.json' with { type: 'json' }

const [tx, ty] = spec.tile
const file = new URL(`../public/harbor/14-${tx}-${ty}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
const match = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry().filter((ring) => match(feature, [ring], 1035736))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1035736)(m)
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

test('1035736: packed relief stays on its lot and within the detail budget', () => {
  assert.ok(index.length / 3 < 12000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (const p of points) if (p.y < 2) assert.ok(p.z > -1.37)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9)
  }
})

// Fit the four wall corners, then check marks not used for the transform.
test('1035736: visible opening marks reproject within 6 pixels on the front plane', () => {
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

test('East 54th: the door sits behind the windows, not on the iron fence', () => {
  near(front(4.94, 1.57).depth, 0.454)
  near(front(2.24, 2.34).depth, 0.2)
  for (const y of [6.05, 10.5, 14.5, 18.35]) {
    for (const x of [2, 5, 8.1]) near(front(x, y).depth, 0.2)
  }
  near(front(5, 5.29).depth, -1.09)
  near(front(5, 10.15).depth, -0.86)
  near(front(2.54, 10.15).depth, 0.2)
  near(front(5.51, 13.6).depth, -0.32)
})

test('East 54th: front and rear terraces flank the taller roof; the rear has a clipped bay', () => {
  for (const [d, h] of [[0.1, 22.35], [3.6, 19.91], [4.5, 24.58], [6, 23.56], [26, 19.93], [29, 19.93]]) {
    near(top(5.6, d).y, h)
  }
  near(top(2.5, 17).y, 28.07)
  near(top(9.4, 17).y, 27.1)
  assert.equal(top(10.5, 22), undefined)
  assert.equal(top(2, 29), undefined)
})

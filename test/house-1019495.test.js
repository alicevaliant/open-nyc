import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Matrix3, Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1019495.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature && f.loadGeometry().some(r => match(f, [r], spec.bin)))
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1019495))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1019495)(m)
const { position, index, detail } = m.pack()
const [a, b] = spec.ring
const angle = Math.atan2(b[1] - a[1], b[0] - a[0])
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
  points.push(new Vector3(x, position[i + 1] + 0.68, z).applyAxisAngle(new Vector3(0, 1, 0), angle))
}

function probe(origin, direction) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...direction))
  const p = new Vector3()
  let nearest = Infinity, hit
  for (let i = 0; i < index.length; i += 3) {
    if (!ray.intersectTriangle(points[index[i]], points[index[i + 1]], points[index[i + 2]], false, p)) continue
    const d = p.distanceTo(ray.origin)
    if (d < nearest) {
      nearest = d
      hit = { x: p.x, y: p.y, z: p.z, kind: detail[3 * index[i] + 2] }
    }
  }
  return hit
}
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 40, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

// Map front-plane metres back to the original preview via the two diagonals.
function projection(corners, width, height) {
  const [a, b, c, d] = corners.map(([x, y]) => new Vector3(x, y, 1))
  const basis = new Matrix3().set(b.x, d.x, a.x, b.y, d.y, a.y, 1, 1, 1)
  const scale = c.applyMatrix3(basis.invert())
  a.multiplyScalar(-scale.z)
  b.multiplyScalar(scale.x).sub(a)
  d.multiplyScalar(scale.y).sub(a)
  return (x, y, u, v) => {
    const q = a.clone().addScaledVector(b, x / width).addScaledVector(d, 1 - y / height)
    assert.ok(Math.hypot(q.x / q.z - u, q.y / q.z - v) < 5, `missed ${u},${v}`)
  }
}

test('the selected packed shell is finite and below the study budget', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length > 2000 && index.length <= 36000)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `collapsed triangle ${i / 3}`)
  }
})

test('East Fortieth plate: portal, tripartite and single sashes, two balconies and raised parapet', () => {
  const photo = spec.sources[0]
  const check = projection(photo.controlsPx, 28.9696, 24.92)
  for (const point of photo.checksPx) check(...point)
  for (const x of spec.fit.bays) {
    for (const y of spec.fit.sills) {
      const glass = front(x + 0.123, y + 0.52)
      near(glass.z, -0.235)
      near(glass.kind, 9.375)
    }
    near(front(x, 24.79).z, 0.63)
  }
  near(front(14.96, 1.73).z, -0.44)
  for (const y of [11.64, 17.81]) near(front(12.84, y + 0.03).z, 0.61)
  for (const [x, h] of [[5.4, 29.68], [15.7, 30.25], [24.67, 29.68]]) near(top(x, 0.27).y, h)
  near(top(14.36, -0.72).y, 0.15)
  assert.equal(top(14.44, -0.91), undefined)
})

test('East Fortieth H-plan: keep both courts open around the stair, measured deck and tank cone', () => {
  for (const x of [3.17, 24.64]) {
    near(top(x, 5.2).y, 27.9)
    assert.equal(top(x, 13.3), undefined)
    near(top(x, 18.4).y, 27.9)
  }
  near(top(7.4, 13.2).y, 30.74)
  near(top(10.3, 15.1).y, 30.77)
  near(top(17.32, 13.6).y, 32.59)
  near(top(16.55, 8.8).y, 37.95)
  near(top(15.55, 8.8).y, 37.328)
})

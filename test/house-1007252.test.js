import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Matrix3, Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1007252.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1007252))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1007252)(m)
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
const top = (x, d) => probe([x, 50, -d], [0, -1, 0])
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
    assert.ok(Math.hypot(q.x / q.z - u, q.y / q.z - v) < 6, `missed ${u},${v}`)
  }
}

test('1007252 mesh limits its frontage projection, and has no collapsed triangles', () => {
  assert.ok(index.length <= 36000)
  for (const p of points) assert.ok(p.z < 0.51 && p.y > -0.7)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9)
  }
})

test('495 Broadway: opening edges at the arcades and four gridded ranks', () => {
  const { fit, sources: [{ controlsPx, marksPx }] } = spec
  const check = projection(controlsPx, fit.width, fit.eave)
  let i = 0
  for (const x of fit.ground) {
    for (const a of [x - 1.8, x + 1.8]) check(a, 3.58, ...marksPx[i++])
    near(front(x + 0.3, 2).z, x === fit.ground[1] ? 0 : -0.66)
    near(front(x, 4.29).kind, 9.375)
  }
  for (const x of fit.ground) check(x, 4.65, ...marksPx[i++])
  for (const [y, h] of fit.floors) for (const x of fit.axes) {
    check(x - 1.63, h, ...marksPx[i++])
    near(front(x + 0.21, y + 0.19).z, -0.38)
    near(front(x + 0.21, y + 0.19).kind, 9.375)
    near(front(x, h + 0.075).z, 0.256)
  }
  for (const x of fit.axes) {
    check(x, 26.34, ...marksPx[i++])
    near(front(x, 26).kind, 9.375)
    near(front(x, 26).z, -0.48)
  }
  for (const [y] of fit.floors) for (const x of fit.axes) {
    if (y === 6.12 && x === fit.axes[0]) continue
    check(x + 1.63, y, ...marksPx[i++])
  }
  assert.equal(i, marksPx.length)
})

test('495 Broadway: double copper front, saddle and two high cones', () => {
  for (const [x, y] of [[2.8, 29], [7.24, 29], [11.5, 29], [4.4, 32.8], [6, 33], [11, 33]]) {
    near(front(x, y).kind, 9.375)
  }
  near(top(8, 1.55).y, 39.01)
  near(top(8, 5.25).y, 35.31)
  near(top(8, 38.3).y, 34.57)
  near(top(8, 61.3).y, 35.0484)
  near(top(5.062, 33.13).y, 44.36)
  near(top(9.185, 48.6).y, 44.49)
})

test('495 Broadway: existing 4 m shop slot keeps its wall and has no projecting doorway', () => {
  // The independent slot is centered 8.322 m along the Broadway face.
  for (let j = 0; j <= 16; j++) {
    const x = 6.322 + j / 4
    near(front(x, 1.6).z, 0)
    assert.ok(front(x, 3.48).z < 0.055)
  }
})

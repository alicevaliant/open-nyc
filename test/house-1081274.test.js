import test from 'node:test'
import assert from 'node:assert/strict'
import { packMatchedRing, rotatedPoints, assertTriangleAreas, meshProbe } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Matrix3, Vector3 } from 'three'
import { decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1081274.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const { position, index, detail } = packMatchedRing(match, feature, 1081274)
const points = rotatedPoints(position, spec.ring)

const probe = meshProbe(points, index, detail)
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
    assert.ok(Math.hypot(q.x / q.z - u, q.y / q.z - v) < 4, `missed ${u},${v}`)
  }
}

test('1081274 mesh limits its frontage projection, and has no collapsed triangles', () => {
  assert.ok(index.length <= 36000)
  for (const p of points) assert.ok(p.z < 4.8 && p.y > -0.7)
  assertTriangleAreas(points, index, 1e-9)
})

test('St. Monica: high arch, crown and two lower flanks align to the oblique reading', () => {
  const check = projection(spec.sources[0].controlsPx, 24.31, 31)
  check(8.68, 10, 157, 455)
  check(15.62, 10, 256, 443)
  check(12.15, 21.87, 209, 240)
  check(12.15, 1.77, 193, 617)
  check(12.13, 27.2, 216, 156)
  check(3.24, 12.91, 96, 422)
  check(21.26, 12.91, 352, 359)
  near(front(12.15, 11.83).z, 0.56)
  for (const x of [3.24, 21.26]) near(front(x - 0.48, 7.89).z, -0.281)
  for (let i = 0; i < 6; i++) near(front(9.24 + i * 1.157, 13.45).z, -0.321)
  near(top(8.2, -2.11).y, 1.416)
  near(top(8.2, -4.55).y, 0.177)
})

test('St. Monica: two aisle roofs below nave, two low annexes, four pointed pinnacles', () => {
  near(top(11.93, 14).y, 27.51)
  near(top(12.22, 0.26).y, 29.58)
  near(top(7.56, 0.1).y, 24.13)
  near(top(8, 24).y, 27.51 - 3.93 * 1.006)
  near(top(16, 17).y, 27.51 - 4.07 * 0.977)
  for (const x of [3, 21]) near(top(x, 30).y, 14.37)
  near(top(26, 31).y, 5.31)
  near(top(-2, 36).y, 5.9)
  assert.equal(top(26, 12), undefined)
  for (const x of [0.3, 23.92]) near(top(x, -0.131).y, 20.91)
  for (const x of [6.04, 18.13]) near(top(x, -0.131).y, 30.98)
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseFixture, packMatchedRing, rotatedPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { Matrix3, Vector3 } from 'three'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/1001110.json' with { type: 'json' }

const { match, feature } = loadHouseFixture(spec, studiesFor)
const { position, index, detail } = packMatchedRing(match, feature, 1001110)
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

test('1001110 mesh limits its frontage projection, and has no collapsed triangles', () => {
  assert.ok(index.length < 36000)
  for (const p of points) assert.ok(p.z < 2.1 && p.y > -0.7)
  assertTriangleAreas(points, index, 1e-9)
})

test('John Street: three recessed lights, barred basements and central porch', () => {
  const photo = spec.sources[0]
  const check = projection(photo.controlsPx, 12.8173, 11.7)
  for (const point of photo.controlsCheck) check(...point)
  for (const x of spec.fit.axes) {
    assert.ok(front(x + 0.23, 6.17).z < -0.14)
    assert.ok(front(x + 0.15, 9.53).z > 0)
  }
  for (const x of [2.13, 10.87]) {
    near(front(x, 0.84).z, 0.018)
    near(front(x + 0.08, 0.84).z, -0.2)
    near(front(x, 3.08).z, 0.18)
  }
  near(front(6.2, 2.4).z, -0.287)
  near(front(6.2, 3.8).z, 0.73)
  near(front(6.2, 3.9).z, 0.78)
})

test('John Street: shallow upper lights, transverse rails and a pale sash behind each grille', () => {
  const check = projection(spec.sources[0].controlsPx, 12.8173, 11.7)
  for (const x of spec.fit.axes) {
    near(front(x, 7.2).z, -0.052)
    near(front(x + 0.23, 7.84).z, -0.115)
    near(front(x + 0.23, 6.35).z, -0.07)
    near(front(x + 0.23, 4.1).z, -0.115)
    assert.ok(front(x + 0.23, 8.17).z < -0.16)
  }
  for (const x of [2.13, 10.87]) {
    near(front(x + 0.22, 1.02).z, -0.11)
    near(front(x + 0.22, 0.88).z, -0.2)
    near(front(x + 0.22, 1.35).z, -0.191)
  }
  // The left meeting rail must remain visible between iron bars at a street angle.
  near(probe([2.91, 1.02, 1], [-1, 0, -1]).z, -0.11)
  check(10.87, 7.84, 297, 267)
  check(10.87, 6.35, 297, 326)
  check(10.87, 4.1, 294, 417)
  check(10.87, 1.02, 292, 550)
})

test('John Street: roof slopes on both sides of the ridge, stepped rise behind the gable', () => {
  near(top(5.756, 5).y, 14.18 - 0.327 * 0.387)
  near(top(6.26, 10.5).y, 15.82)
  near(top(7.37, 10.5).y, 14.87)
  near(top(3, 4).y, 14.18 - (6.40865 - 0.0653 * 4 - 3) * (14.18 - 11.7) / 6.40865)
  near(top(9, 4).y, 14.18 - (9 - 6.40865 + (12.8173 - 11.443) * 4 / 23.781) * (14.18 - 12.28) / 6.40865)
})

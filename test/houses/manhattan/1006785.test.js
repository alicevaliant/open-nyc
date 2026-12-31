import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseFixture, packMatchedRing, rotatedPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { Matrix3, Vector3 } from 'three'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/1006785.json' with { type: 'json' }

const { match, feature } = loadHouseFixture(spec, studiesFor)
const { position, index, detail } = packMatchedRing(match, feature, 1006785)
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

test('1006785 mesh limits its frontage projection, and has no collapsed triangles', () => {
  assert.ok(index.length < 30000)
  for (const p of points) assert.ok(p.z < 2.1 && p.y > -0.7)
  assertTriangleAreas(points, index, 1e-9)
})

test('Stuyvesant: three upper bays, two shuttered windows and offset fanlight', () => {
  const photo = spec.sources[0]
  const check = projection(photo.controlsPx, 9.063, 12.02)
  for (const [row, bay, l, t, r, b] of photo.aperturesPx) {
    const entry = row === 0 && bay === 2
    const [y, h, w, ...axes] = spec.fit.levels[row ? row + 1 : entry ? 1 : 0]
    const x = axes[entry ? 0 : bay]
    check(x - w / 2, h, l, t)
    if (r) check(x + w / 2, y, r, b)
  }
  for (const x of [1.712, 4.392, 7.034]) {
    near(front(x, 6).z, -0.17)
    near(front(x, 10).z, -0.17)
    near(front(x, 10.78).z, -0.198)
  }
  near(front(4.443, 2.12).z, -0.17)
  near(front(5.36, 2.19).z, 0.099)
  near(front(7.51, 3.88).z, -0.27)
  near(front(7.51, 1.84).z, -0.182)
  near(top(7.4, -0.68).y, 1.1)
  assert.ok(top(7.4, -1.84).y < 0.2)
})

test('Stuyvesant: low west light behind the fence and two recessed round heads', () => {
  const check = projection(spec.sources[0].controlsPx, 9.063, 12.02)
  // The outer corner lies on the wall; probe from inside the fence for the glazing.
  const corner = points.find(p => Math.abs(p.y - 0.73) < 0.001 && Math.abs(p.x - 1.19) < 0.001 && Math.abs(p.z) < 0.001)
  assert.ok(corner)
  check(corner.x, corner.y, 62, 666)
  near(front(1.33, 0.48, 1).z, -0.26)
  near(front(1.45, 0.48, 1).z, -0.215)
  near(front(1.33, 0.8, 1).z, 0)
  near(front(4.44, 0.48, 1).z, 0)
  for (const x of [2.96, 6.08]) {
    near(front(x, 14.7).z, -0.515)
    near(front(x + 0.54, 14.7).z, -0.37)
    near(front(x + 0.137, 14.5).z, -0.475)
    near(front(x, 13.89).z, -0.465)
  }
})

test('Stuyvesant: gable, two dormers, rear rise and lower wing', () => {
  near(top(4.5, 1).y, 12.981)
  for (const x of [2.96, 6.08]) near(top(x, 1).y, 15.146)
  near(top(5, 7.9).y, 16.7)
  near(top(5, 10).y, 15.504)
  near(top(4, 14).y, 14.56)
  near(top(7, 17).y, 10.15)
  assert.equal(top(4.9, 17), undefined)
})

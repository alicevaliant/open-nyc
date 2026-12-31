import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseFixture, packMatchedRing, rotatedPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { Matrix3, Vector3 } from 'three'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/1008626.json' with { type: 'json' }

const { match, feature } = loadHouseFixture(spec, studiesFor)
const { position, index, detail } = packMatchedRing(match, feature, 1008626)
const points = rotatedPoints(position, spec.ring)

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 160, -d], [0, -1, 0])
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

test('Bobst Library: nine south head slots, five deep openings and split service bay', () => {
  const width = spec.fit.spanM, pitch = width / 9.55
  const check = projection(spec.sources[0].controlsPx, width, spec.fit.height)
  for (let i = 0; i < 9; i++) {
    const x = pitch * (i + 0.72)
    near(front(x, 40.5).z, -0.56)
    near(front(x, 6.3).z, 0)
    if (i >= 2 && i <= 6) {
      near(front(x, 3).z, -1.07)
      near(front(x + 0.5, 21).z, -0.39)
    }
  }
  near(front(46, 2.1).z, -0.84)
  near(front(52, 2.1).z, -0.77)
  check(pitch * 7.45 - 0.72, 5.77, 165, 570)
  check(pitch * 8.99, 5.77, 241, 558)
  check(pitch * 7.45, 41.76, 191, 113)
  check(pitch * 7.99, 39.72, 208, 111)
})

test('Bobst: splayed stone coves flank the service opening and divide the head slots', () => {
  const check = projection(spec.sources[0].controlsPx, spec.fit.spanM, spec.fit.height)
  // Visible edges to either side of the pale foot, and of the dark cut
  // under the beam. Project actual outer corners from the built mesh.
  for (const [x, y, u, v] of [
    [48.23, 7.65, 194, 534],
    [49.59, 7.65, 206, 532],
    [54.24, 5.77, 244, 557],
    [55.6, 5.77, 260, 555],
  ]) {
    const edge = points.find(p => Math.abs(p.x - x) < 0.02 && Math.abs(p.y - y) < 0.002 && Math.abs(p.z) < 0.002)
    assert.ok(edge)
    check(edge.x, edge.y, u, v)
  }
  near(front(48.91, 7.93).z, -0.28)
  for (const y of [10, 40]) assert.ok(front(48.91, y).z < -0.51)
  assert.ok(front(54.92, 3).z < -0.51)
  for (let i = 2; i <= 6; i++) {
    const x = (i + 0.72) * spec.fit.spanM / 9.55
    near(front(x, 21).z, 0)
    near(front(x - 0.5, 21).z, -0.39)
  }
})

test('Bobst: two low openings below otherwise blind east bays', () => {
  const east = meshProbe(rotatedPoints(position, spec.ring.slice(1)), index, detail)
  const wall = (x, y) => east([x, y, 2], [0, 0, -1]).z
  near(wall(4, 1), -0.12)
  for (const x of [10, 16]) {
    near(wall(x, 1.8), -0.78)
    near(wall(x, 2), -0.12)
  }
})

test('Bobst basal ring stops at the generated rooftop parts', () => {
  near(top(42, 12).y, 43.68)
  assert.ok(index.length <= 36000)
  for (const p of points) assert.ok(p.y <= 43.681 && p.z < 0.33)
  assertTriangleAreas(points, index, 1e-9)
})

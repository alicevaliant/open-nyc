import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseFixture, packMatchedRing, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/1001012.json' with { type: 'json' }

const { match, feature } = loadHouseFixture(spec, studiesFor)
const { position, index, detail } = packMatchedRing(match, feature, 1001012)
const [a, b] = spec.ring
const angle = Math.atan2(b[1] - a[1], b[0] - a[0])
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
  points.push(new Vector3(x, position[i + 1] + 0.68, z).applyAxisAngle(new Vector3(0, 1, 0), angle))
}

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 70, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('1001012 production match has a bounded, nondegenerate mesh', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-9)
})

test('Pine and William: fitted corners and arch limits survive mesh packing', () => {
  const { pine, pineControls, william, williamControls } = spec.fit
  function check(matrix, controls, tolerance, side) {
    const u = spec.ring.at(-1), dx = u[0] - a[0], dz = u[1] - a[1]
    const rotation = Math.atan2(dz, dx) - angle
    for (const [x, y, i, j] of controls) {
      const p = points.find(p => {
        const h = side ? p.x * Math.cos(rotation) + p.z * Math.sin(rotation) : p.x
        return Math.hypot(h - x, p.y - y) < 0.001
      })
      assert.ok(p, `missing ${x}, ${y}`)
      const h = side ? p.x * Math.cos(rotation) + p.z * Math.sin(rotation) : p.x
      const [r, s, w] = matrix.map(([a, b, c]) => a * h + b * p.y + c)
      assert.ok(Math.hypot(r / w - i, s / w - j) < tolerance)
    }
  }
  check(pine, pineControls, 5, false)
  check(william, williamControls, 1.7, true)
})

test('Pine: canopy, column shafts, actual door recess and leaded window', () => {
  near(front(8, 2).z, -0.91)
  near(front(8, 4.72).z, 1.13)
  assert.ok(front(6.89, 1.5).z > 0.65)
  near(front(8.12, 8.14).z, -0.94)
  assert.equal(front(8.12, 8.14).kind, 9.375)
  assert.ok(front(8.44, 22.2).z > -0.4)
})

test('Pine: projecting brick rim, recessed stone field and rolled inner moulding', () => {
  near(front(8, 12.75).z, -0.54)
  near(front(8, 12.15).z, -0.46)
  near(front(6.1, 12.55).z, 0.085)
  near(front(6.1, 13.12).kind, 0.125)
  assert.ok(front(8, 14.45).z > front(8, 13.72).z + 0.2)
})

test('Pine: the fans reach above both lower heads, behind the kneeling pair', () => {
  for (const [x, u, v] of [[7.33, 341, 420], [9.19, 377, 426]]) {
    const tip = points.find(p => Math.hypot(p.x - x, p.y - 6.78, p.z - 0.4) < 0.001)
    assert.ok(tip)
    // Compare the outline to the photograph on the Pine plane, not a depth calibration.
    const [a, b, c] = spec.fit.pine.map(([i, j, k]) => i * tip.x + j * tip.y + k)
    assert.ok(Math.hypot(a / c - u, b / c - v) < 4)
    const side = Math.sign(x - 8.26)
    const wing = front(x + side * 0.34, 6.32)
    assert.ok(wing.z > 0.4 && wing.z < front(x - side * 0.2, 6.1).z)
  }
})

test('William Street: aisle decks, both gable slopes and the taller rear block', () => {
  near(top(1, 11).y, 12.915)
  near(top(4, 10).y, 19.98)
  near(top(8.44, 11).y, 21.5175)
  near(top(11, 13).y, 20.7569)
  near(top(15.3, 10).y, 12.915)
  near(top(5.4, 29).y, 25.595)
  near(top(2, 29).y, 23.835)
  assert.equal(top(19, 18), undefined)
})

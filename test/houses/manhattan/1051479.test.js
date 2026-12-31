import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseFixture, packMatchedRing, rotatedPoints, meshProbe } from '../../../support/house-mesh.js'
import { Vector3 } from 'three'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/1051479.json' with { type: 'json' }

const { match, feature } = loadHouseFixture(spec, studiesFor)
const { position, index, detail } = packMatchedRing(match, feature, 1051479)
const points = rotatedPoints(position, spec.ring)

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 52, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('East 98th: fitted portal and adjacent sash on the exact school ring', () => {
  assert.ok(index.length < 36000)
  near(front(15.45, 0.1).z, 1.02)
  near(front(15.45, 0.3).z, 0.73)
  near(front(14.22, 0.65).z, 0.615)
  near(front(16.68, 3.96).z, 0.579)
  near(front(15.45, 4.55).z, 0.66)
  near(front(15.45, 3.9).z, 0.24)
  near(front(12.35, 1.09).z, 0.16)
  near(front(12.35, 2).z, 0.065)
  assert.equal(front(12.4, 2).kind, 9.375)
})

test('East 98th: landing, recessed leaves and arched transom behind the paneled jamb', () => {
  near(front(16.68, 0.3).z, 0.92)
  near(front(15.79, 2).z, -0.468)
  near(front(15.5, 3.57).z, -0.51)
  near(probe([15.45, 2, -0.16], [1, 0, 0]).x, 16.12)
  near(probe([15.45, 1, -0.2], [0, -1, 0]).y, 0.41)
})

test('East 98th: near sash has two muntins, quarter rails and a proud meeting rail', () => {
  near(front(12.4, 2).z, -0.13)
  for (const x of [12.35 - 1.27 / 6, 12.35 + 1.27 / 6]) near(front(x, 2).z, -0.107)
  for (const y of [1.718, 2.946]) near(front(12.4, y).z, -0.10)
  near(front(12.4, 2.304).z, 0.05)
})

test('East 98th: stepped upper roofs, narrow high stack and low rear wing', () => {
  near(top(15, 1).y, 32.5)
  near(top(15, 7).y, 34.6)
  near(top(3, 7).y, 40.3)
  near(top(3, 11).y, 45)
  near(top(15, 24).y, 7.2)
  assert.equal(top(3, 24), undefined)
})

test('East 98th: adjacent heads and arch at the fitted photograph controls', () => {
  const axis = new Vector3(400, 156, 500).normalize()
  const up = new Vector3(-19, -1550, 500).normalize()
  const normal = new Vector3().crossVectors(up, axis)
  // Flatten projecting trim to the wall for the planar fit.
  for (const [x, y, u, v] of [
    [11.715, 3.587, 40, 259], [17.915, 3.393, 302, 367],
    [21.015, 3.296, 363, 393], [15.45, 3.85, 223, 314],
  ]) {
    const p = points.find(p => Math.hypot(p.x - x, p.y - y) < 0.002 && p.z > 0)
    assert.ok(p)
    const q = normal.clone().multiplyScalar(5.58)
      .addScaledVector(axis, p.x - 8.73).addScaledVector(up, p.y - 0.705)
    assert.ok(Math.hypot(250 + 500*q.x/q.z - u, 333 + 500*q.y/q.z - v) < 7)
  }
})

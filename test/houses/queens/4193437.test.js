import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseFixture, packMatchedRing, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/4193437.json' with { type: 'json' }

const { match, feature } = loadHouseFixture(spec, studiesFor)
const { position, index, detail } = packMatchedRing(match, feature, 4193437)
const [a, b] = spec.ring
const angle = Math.atan2(b[1] - a[1], b[0] - a[0])
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
  points.push(new Vector3(x, position[i + 1] + 0.73, z).applyAxisAngle(new Vector3(0, 1, 0), angle))
}

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 40, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('4193437: finite, non-degenerate packed triangles under the study budget', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})

test('Resurrection: check packed rake, glazing and spire marks against the oblique view', () => {
  const { camera, focal, rotation } = spec.fit
  for (const [x, y, d, u, v] of spec.sources[0].controls) {
    const point = points.find(p => Math.hypot(p.x - x, p.y - y, p.z + d) < 0.002)
    assert.ok(point, `missing mesh corner at ${x}, ${y}, ${d}`)
    const [a, b, c] = rotation.map(([i, j, k]) =>
      i * (point.x - camera[0]) + j * (point.y - camera[1]) + k * (-point.z - camera[2]))
    assert.ok(Math.hypot(480 + focal * a / c - u, 320 - focal * b / c - v) < 6, `${u},${v}`)
  }
})

test('Resurrection: paired gable lights and triple lower group, separated doors and bevel', () => {
  for (const x of [4.41, 5.83]) assert.equal(front(x, 7.13).kind, 9.375)
  for (const x of [4.71, 5.36, 6.01]) assert.equal(front(x, 1.66).kind, 9.375)
  for (const x of [2.48, 8.25]) near(top(x, -0.39).y, 0.12)
  assert.ok(front(11.51, 1).z < -0.9)
  near(front(15.13, 2).z, -11.035)
  for (let j = 1; j <= 8; j++) {
    const d = 10.62 - (j - 0.5) * 0.27
    near(probe([15, 2, -d], [0, -1, 0]).y, 0.17 - 0.168 * j)
  }
})

test('Resurrection: timber reveals and rails stop below clear lancet heads', () => {
  for (const x of spec.fit.lights) {
    near(front(x - 0.69, 6.84).z, -2.58)
    near(front(x, 6.84).z, -2.672)
    near(front(x, 7.16).z, -2.662)
    assert.equal(front(x, 7.5).kind, 9.375)
    near(front(x, 7.5).z, -2.71)
  }
  // The split braces must not poke through the slate, even from above.
  const { ridge, peak, drift, pitch } = spec.fit
  for (const x of [3.49, 6.97]) {
    const d = 2.84
    near(top(x, d).y, peak - pitch * Math.abs(x - ridge - drift * d))
  }
  // Shadowed panels are behind the bowed soffit.
  near(front(5.23, 10.25).z, -2.45)
  for (const x of [4.96, 5.5]) near(front(x, 9.92).z, -2.84)
})

test('Resurrection: the spire vent flares at the base and its blades project ahead of the recess', () => {
  near(front(15.52, 8.30).z, -12.22)
  assert.ok(front(15.52, 9.18).z < -13)
  near(front(14.95, 8.75).z, -12.4)
  assert.ok(front(14.95, 8.95).z > -12.35)
  near(front(14.95, 7.69).z, -12.16)
  near(front(14.95, 9.48).z, -12.4)
  near(front(14.95, 9.77).z, -12.17)
})

test('Resurrection: ridge drift, crossing, spire and separate lower rear levels', () => {
  near(top(5.131, 10).y, 12.014)
  near(top(4.853, 30).y, 12.014)
  near(top(10, 21.74).y, 9.86)
  near(top(14.95, 15.46).y, 19.54)
  near(top(17, 22.52).y, 3.835)
  near(top(17, 37.53).y, 3.36)
  assert.equal(top(15, 7), undefined)
})

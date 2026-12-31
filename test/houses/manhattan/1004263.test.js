import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseFixture, packMatchedRing, meshProbe } from '../../../support/house-mesh.js'
import { Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/1004263.json' with { type: 'json' }

const { match, feature } = loadHouseFixture(spec, studiesFor)
const { position, index, detail } = packMatchedRing(match, feature, 1004263)
const [a, b] = [spec.ring[0], spec.ring[5]]
const angle = Math.atan2(b[1] - a[1], b[0] - a[0])
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
  points.push(new Vector3(x, position[i + 1] + 0.68, z).applyAxisAngle(new Vector3(0, 1, 0), angle))
}

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 70, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.004, `${a} vs ${b}`)

test('Clinton shoulders, two roof planes, low rear and stone stair remain distinct', () => {
  assert.ok(position.every(Number.isFinite) && index.length < 36000)
  near(top(2.1, 1).y, 12.23)
  near(top(7.8616, 10).y, 14.59)
  near(top(2.1116, 10).y, 14.59 - 5.75 * 0.702)
  near(top(11.1116, 10).y, 14.59 - 3.25 * 0.698)
  near(top(7, 23).y, 6.98)
  near(top(7.7, -1.1).y, 2.5 - 8 / 6)
  assert.ok(front(11.9, 3.68).kind > 9.125)
})

function photoError(point, [u, y]) {
  const v = point.clone().sub(new Vector3(17.413, 1.6, 5.377))
  v.applyAxisAngle(new Vector3(0, 1, 0), -0.867)
  v.applyAxisAngle(new Vector3(1, 0, 0), 0.00984)
  v.applyAxisAngle(new Vector3(0, 0, 1), -0.03284)
  return Math.hypot(480 - 991 * v.x / v.z - u, 360 + 991 * v.y / v.z - y)
}

test('inclined awning follows the entrance photograph, not a level slab', () => {
  near(top(13.17, -1.505).y, 2.84)
  const target = spec.sources[0].controlsPx.awningFrontLeftRightCrown
  for (const [i, x] of [12.393, 13.947, 13.17].entries()) {
    const point = points.find(p => Math.abs(p.x - x) < 0.001 && Math.abs(p.z - 3.01) < 0.001 && Math.abs(p.y - (i === 2 ? 3.12 : 2.38)) < 0.001)
    assert.ok(photoError(point, target[i]) < 9)
  }
})

test('portal retreats behind the curved opening and leaves the approach clear between planted pots', () => {
  near(front(13.17, 2.19, 0.28).z, 0)
  near(front(13.17, 1.8).z, -0.29)
  near(front(13.17, 0.31).z, -0.29)
  near(front(13.47, 0.7).z, -0.25)
  assert.ok(front(13.47, 0.7).kind > 9.125)
  // Look back through the fence at each wide lip and its narrower foot.
  for (const [x, y, rim] of [[11.78, 0.62, 1.407], [13.82, 0.49, 1.177], [14.7, 2.952, 1.104]]) {
    near(front(x, y, 2).z, rim)
    assert.ok(front(x, y - 0.37, 2).z < rim - 0.04)
  }
  near(top(14.7, -0.8).y, 3.435)
})

test('the long canopy hem breaks toward the wall at the photographed elbow', () => {
  const elbow = points.find(p => Math.abs(p.x - 12.393) < 0.001 && Math.abs(p.z - 0.68) < 0.001 && p.y > 2.42)
  assert.ok(elbow && photoError(elbow, [531, 228]) < 9)
})

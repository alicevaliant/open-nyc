import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseFixture, packMatchedRing, rotatedPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/3397012.json' with { type: 'json' }

const { match, feature } = loadHouseFixture(spec, studiesFor)
const { position, index, detail } = packMatchedRing(match, feature, 3397012)
const points = rotatedPoints(position, spec.ring)

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 190, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('3397012: exact tile dispatch and mesh bounds', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-9)
})

test('Lawrence Street: low court behind the tall slab and raised ends of the west terrace', () => {
  near(top(28, 26).y, 12.18)
  near(top(15, 2).y, 20.37)
  near(top(4, 2).y, 23.19)
  near(top(42, 3.8).y, 25.98)
  near(top(9, 10).y, 148.2)
  near(top(24, 8).y, 154.4)
  near(top(29, 16).y, 159.8)
  near(front(0.36, 18).z, -0.135)
  near(front(0.36, 16.61).z, -0.1)
  near(front(3.45, 18).z, -0.02)
})

test('Staggered cassettes above the setback line up with the left end of the photo', () => {
  const pitch = spec.fit.pitch, y = spec.fit.podium + 3 * pitch
  for (const x of [1.78, 9.54]) {
    near(front(x, y + 1.6).z, -4.884 + 0.0193 * x + 0.108)
    assert.equal(front(x, y + 1.6).kind, 0)
    near(front(x, y + pitch + 1.6).kind, 9.375)
  }
  // Two bottom corners of the solid strips on the rectified tower plane.
  for (const [x, u, v] of [[1.16, 91, 440], [8.92, 202, 502]]) {
    const w = 0.470605 * x + 0.73476 * y + 14.9403
    const px = (606.135 * x + 175.031 * y - 2466.6) / w
    const py = (541.134 * x - 127.357 * y + 19172.7) / w
    assert.ok(Math.hypot(px - u, py - v) < 6)
  }
})

test('Lawrence podium: through corner light and three- versus four-light sashes', () => {
  near(front(0.36, 16.61).kind, 9.375)
  near(front(2.22, 16.61).kind, 0)
  near(front(0.56, 19.64).z, -0.042)
  // The right half of group two has an undivided light only on the lower tier.
  near(front(6.09, 14).kind, 9.375)
  near(front(6.09, 18).z, -0.042)
  near(front(6.09, 19.65).kind, 9.375)
  // The sixth group expands across the former pier before the regular bays resume.
  near(front(23.05, 18.3).kind, 9.375)
  near(front(21.86, 16.68).kind, 9.375)
})

test('Tower: fixed pairs of dark feet and two through-glass strips across both phases', () => {
  for (const row of [3, 4]) {
    const y = spec.fit.podium + row * spec.fit.pitch + 0.58
    for (const x of [0.75, 3.03, 8.42, 10.84]) near(front(x, y).z, -4.884 + 0.0193 * x + 0.104)
    for (const x of [20.35, 34.32]) near(front(x, y).kind, 9.375)
  }
})

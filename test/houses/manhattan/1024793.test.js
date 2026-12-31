import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, inwardPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { draw } from '../../../src/houses/manhattan/1024793.js'
import spec from '../../../surveys/1024793.json' with { type: 'json' }

const { position, index, detail } = packHouse(draw, spec)
// Recover the study frame from packed city vertices. Positive z is into the lot.
const points = inwardPoints(position, spec.ring)

const probe = meshProbe(points, index, detail, (p, kind) => ({ depth: p.z, height: p.y, kind }))
const front = (x, h) => probe([x, h, -3], [0, 0, 1])
const top = (x, d) => probe([x, 80, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('Broadway: two stepped lips, roof wings, centre and tall rear housing', () => {
  for (const [x, d, y] of [[4, 10, 39.06], [32, 10, 39.06], [13, 4, 42.7],
    [18, 24, 51.79], [18, 29, 49.28], [26, 31, 46.34]]) {
    const hit = top(x, d)
    near(hit.height, y)
    assert.equal(hit.kind, 5)
  }
  near(top(2, 0.3).height, 40.6)
  near(top(11, 0.3).height, 43.74)
  near(top(19, 0.3).height, 45.29)
  assert.equal(top(36, 29), undefined)
})

test('Broadway and West 49th: seven levels of pairs with deeper central three', () => {
  const side = (x, y) => {
    const d = 34.025 - x
    return probe([0.041 * d - 2.997, y, 0.99915 * d + 0.123], [0.99915, 0, -0.041])
  }
  for (const y of [15.37, 26.38, 37.39]) {
    for (const x of [2.09, 3.61, 35.7]) near(front(x, y).depth, 0.225)
    for (const x of [14.18, 18.18, 23.7]) near(front(x, y).depth, 0.325)
    near(front(18.94, y).depth, 0)
    for (const x of [4.17, 11.91, 18.12, 31.75]) assert.equal(side(x, y).kind, 9.375)
    assert.equal(side(17.27, y).kind, 0)
  }
  near(front(3.86, 2.9).depth, 0)
  const glassCorners = points.filter(({ y }, i) => y > 13 && detail[i * 3 + 2] === 9.375)
  assert.equal(glassCorners.length, 4 * 2 * (9 + 7) * 7)
})

test('The Broadway lip stops at both round-headed openings', () => {
  for (const x of [15.07, 22.95]) {
    // The course once crossed both openings at y = 40.45–40.60.
    for (const y of [39.69, 40.55, 40.97]) near(front(x, y).depth, 0.19)
    for (const sign of [-1, 1]) {
      near(front(x + sign * 0.67, 40.55).depth, -0.21)
      // A diagonal across the mouth should meet a jamb behind the wall.
      near(probe([x + sign * 0.3, 40.2, -0.25], [sign, 0, 1]).depth, 0.04)
      near(front(x + sign * 0.33, 41.51).depth, 0.24)
      near(front(x + sign * 0.5, 41.51).depth, 0)
    }
    near(front(x, 41.75).depth, 0)
  }
})

test('Upper relief returns to the masonry on Broadway and West 49th', () => {
  const up = (x, y, z) => probe([x, y, z], [0, 1, 0]).height
  near(up(2.09, 13.99, 0.21), 15)
  near(up(2.09, 17.2, -0.02), 17.47)
  near(up(2.85, 38.25, -0.03), 38.5)
  const side = inwardPoints(position, [spec.ring.at(-1), spec.ring[0]])
  const sideProbe = meshProbe(side, index, detail, p => p.y)
  // Halfway along each angled rib directly above a pair of windows.
  for (const center of spec.fit.rows.slice(0, -1)) {
    const y = center + 1.16
    for (const sign of [-1, 1]) {
      for (const x of [14.94, 18.94, 22.94]) near(up(x + sign * 0.67, y + 0.2, -0.07), y + 0.49)
      for (const x of [12.68, 17.22, 21.87])
        near(sideProbe([x + sign * 0.74, y + 0.2, -0.07], [0, 1, 0]), y + 0.49)
    }
  }
})

test('1619 Broadway: packed faces stay finite, clear of the shop plane and within budget', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length / 3 <= 12000)
  for (const { y, z } of points) {
    assert.ok(y >= -0.651 && y <= 51.8)
    if (y < 4.3) assert.ok(z > -0.001)
  }
  assertTriangleAreas(points, index, 1e-6)
})

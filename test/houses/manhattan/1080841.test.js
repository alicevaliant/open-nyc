import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, inwardPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { draw } from '../../../src/houses/manhattan/1080841.js'
import spec from '../../../surveys/1080841.json' with { type: 'json' }

const { position, index, detail } = packHouse(draw, spec)
// Recover the study frame from packed city vertices. Positive z is into the lot.
const points = inwardPoints(position, spec.ring)

const probe = meshProbe(points, index, detail, (p, kind) => ({ depth: p.z, height: p.y, kind }))
const front = (x, h) => probe([x, h, -5], [0, 0, 1])
const top = (x, d) => probe([x, 40, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('222 West 45th: low street roof, raised rear and lower west return', () => {
  for (const [x, d, h] of [[8, 5, 15.305], [16, 15, 18.415], [6, 19, 21.105],
    [13, 23, 24.295], [30, 12, 6.32], [10, 2, 15.305], [12, -2.5, 4.005]]) near(top(x, d).height, h)
  assert.equal(top(30, 2), undefined)
  assert.equal(top(12, -4.1), undefined)
})

test('three deep arches below the frieze; flanking cases and suspended canopy', () => {
  for (const x of [11.05, 15.58, 20.11]) {
    near(front(x, 5.8).depth, 0.64)
    near(front(x, 7.84).depth, -0.19)
    near(front(x, 8.06).depth, 0)
    near(front(x, 3.83).depth, -3.87)
  }
  for (const x of [6.45, 24.73]) assert.equal(front(x, 2.78).kind, 9.375)
  near(front(15.58, 13.4).depth, -0.44)
})

test('the alley corner turns into a second entrance below an oval light', () => {
  const u = Math.sin(0.73), v = Math.cos(0.73)
  function corner(y) {
    const hit = probe([2.55 - 9 * u, y, 4.5 - 9 * v], [u, 0, v])
    return { ...hit, projection: (4.5 - hit.depth) / v - 4.5 }
  }
  near(corner(8).projection, -0.004)
  near(corner(3).projection, 3.25)
  near(corner(13.34).projection, 0.31)
  near(corner(16.6).projection, 0.816)
})

test('street canopy clears the sidewalk; triangles remain finite and nondegenerate', () => {
  assert.ok(index.length < 12000 * 3)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (const {x, y, z} of points) {
    assert.ok(y >= -0.651 && y < 24.3)
    if (y < 2.4) assert.ok(z > -0.7 && x > -2.5)
  }
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})

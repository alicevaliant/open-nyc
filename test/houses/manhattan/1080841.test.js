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

const u = Math.sin(0.73), v = Math.cos(0.73)
const point = (x, h, out) => [2.55 + x * v - (4.5 + out) * u, h, 4.5 - x * u - (4.5 + out) * v]

test('the alley corner turns into a second entrance below an oval light', () => {
  function corner(y) {
    const hit = probe(point(0, y, 4.5), [u, 0, v])
    return { ...hit, projection: (4.5 - hit.depth) / v - 4.5 }
  }
  near(corner(8).projection, -0.004)
  near(corner(3).projection, 3.25)
  near(corner(13.34).projection, 0.31)
  near(corner(16.6).projection, 0.816)
})

test('the corner leaves sit behind the lit jambs, beneath a hollow fabric barrel', () => {
  for (const s of [-1, 1]) {
    const leaf = probe(point(s * 0.45, 1.6, 4), [u, 0, v])
    assert.equal(leaf.kind, 9.375)
    near(leaf.depth, point(s * 0.45, 1.6, -0.48)[2])
    for (const [x, h] of [[1.21, 1.6], [1.6, 3.8]])
      assert.equal(probe(point(s * x, h, 4), [u, 0, v]).kind, 9)
    near(probe(point(s * 1.16, 1.6, 2), [0, 1, 0]).height, 2.54)
  }
  near(probe(point(0, 1.6, 2), [0, 1, 0]).height, 3.54)
})

test('marquee lamps drop below the folded soffit, clear of pedestrians and inside the fascia', () => {
  const up = (x, z) => probe([x, 1.6, -z], [0, 1, 0])
  const lens = up(9.66, 1.56)
  assert.equal(lens.kind, 9)
  near(lens.height, 4.005 - 0.468)
  assert.ok(up(9.82, 1.56).height > lens.height)
  near(up(10.45, 1.56).height, 4.005 - 0.335)
  near(up(10.45, 3.79).height, 4.005 - 0.39)
  assert.equal(up(9.29, 2.5).kind, 9)
  assert.equal(up(10.45, 3.96), undefined)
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

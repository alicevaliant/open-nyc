import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, inwardPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { draw } from '../../../src/houses/manhattan/1019943.js'
import spec from '../../../surveys/1019943.json' with { type: 'json' }

const { position, index, detail } = packHouse(draw, spec)
// Recover the study frame from packed city vertices. Positive z is into the lot.
const points = inwardPoints(position, spec.ring)

const probe = meshProbe(points, index, detail, (p, kind) => ({ x: p.x, depth: p.z, height: p.y, kind }))
const front = (x, h) => probe([x, h, -3], [0, 0, 1])
const top = (x, d) => probe([x, 40, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('East 30th: raised middle storey between two lower decks and a front rim', () => {
  for (const [d, y] of [[0.22, 12.98], [1.2, 12.07], [2.1, 14.79], [12.85, 14.79], [13.1, 12.04], [19.9, 12.04]]) {
    const hit = top(1.4, d)
    near(hit.height, y)
    assert.equal(hit.kind, 5)
  }
  assert.equal(top(1.4, 20.8), undefined)
  assert.equal(top(4, 18), undefined)
})

test('No. 208 has a grilled basement, paired upper sash, and tall right-hand stoop', () => {
  for (const [x, y] of [[1.34, 9.2], [3.62, 9.2], [1.35, 7], [3.63, 7], [1.46, 3.4], [1.45, 0.7]]) {
    const hit = front(x, y)
    near(hit.depth, 0.165)
    assert.equal(hit.kind, 9.375)
  }
  near(front(1.4, 0.7).depth, -0.048)
  near(front(3.97, 4.52).depth, 0.245)
  near(front(3.97, 5.34).depth, -0.39)
  near(top(3.97, -0.62).height, 2.17)
  for (let i = 0; i < 10; i++) near(top(3.97, -0.9 - 0.273 * i).height, 2.17 * (10 - i) / 11)
  assert.equal(top(3.97, -3.57), undefined)
})

test('the paired door lights sit behind beading; the transom arches below the hood', () => {
  for (const x of [3.734, 4.206]) {
    near(front(x, 3.32).depth, 0.144)
    assert.equal(front(x, 3.32).kind, 9.375)
    near(front(x + 0.112, 3.32).depth, 0.105)
    near(front(x + 0.153, 3.32).depth, 0.155)
  }
  assert.equal(front(3.97, 4.61).kind, 9.25)
  near(front(4.28, 4.61).depth, 0.16)
  near(front(4.28, 4.7).depth, 0.29)
})

test('pickets flank both sides of the flight without filling the gaps or crossing the stairs', () => {
  const cross = (side, z) => probe([3.97, 1.5, -z], [side, 0, 0])
  for (const [side, x] of [[-1, 3.164], [1, 4.774]]) {
    near(cross(side, 2.125).x, x)
    assert.equal(cross(side, 2.19), undefined)
  }
})

test('packed study is finite and fits the illustrated budget without collapsed triangles', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 12000 * 3)
  assertTriangleAreas(points, index, 1e-9)
})

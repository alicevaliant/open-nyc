import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, inwardPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { draw } from '../../../src/houses/brooklyn/3029670.js'
import spec from '../../../surveys/3029670.json' with { type: 'json' }

const { position, index, detail } = packHouse(draw, spec)
// Recover the study frame from packed city vertices. Positive z is into the lot.
const points = inwardPoints(position, spec.ring)

const probe = meshProbe(points, index, detail, (p, kind) => ({ depth: p.z, height: p.y, kind }))
const front = (x, h) => probe([x, h, -3], [0, 0, 1])
const top = (x, d) => probe([x, 40, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('260 Eastern Parkway: paired roof steps, rear hip, high point, T plan', () => {
  for (const [x, d, y] of [[8, 12, 16.42], [97, 11, 16.42], [26, 10, 20.9], [35, 12, 24.5],
    [67, 9, 24.5], [50, 17, 29.88], [51.4, 25, 25], [51.4, 44, 22.43], [44, 28, 22.56]]) {
    const hit = top(x, d)
    assert.ok(Math.abs(hit.height - y) < 0.09, `roof ${x},${d} gave ${hit.height}`)
    assert.equal(hit.kind, 5)
  }
  assert.equal(top(35, 27), undefined)
  assert.equal(top(68, 27), undefined)
  near(top(8, 20.5).height, 16.42)
  assert.equal(top(16, 20.5), undefined)
})

test('260 Eastern Parkway: paired leaves, hood, recesses, column flutes and stair', () => {
  for (const x of [46.2, 51.25, 56.3]) {
    for (const off of [-0.55, 0.55]) near(front(x + off, 1.94).depth, 0.16)
    near(front(x + 0.24, 8.5).depth, 0.49)
  }
  near(front(51.25, 4.26).depth, -1.02)
  near(front(51.25, 7.2).depth, -1.52)
  for (const x of [61.35, 66.4, 71.45, 76.5]) near(front(x + 0.3, 4.31).depth, 0.24)
  const post = 51.25 + 5.05 / 2
  assert.ok(front(post, 10).depth < -0.88)
  assert.ok(front(post + 0.07, 10).depth > -0.84)
  near(top(51.25, -3.3).height, 1.14)
  for (let i = 1; i <= 8; i++) near(top(51.25, -4.23 - 0.36 * i).height, 1.14 - i * 0.127)
})

test('260 Eastern Parkway: three-light sashes, projecting dark panel and flared capitals', () => {
  for (const x of [46.2, 51.25, 56.3]) {
    for (const h of [9, 13.01, 17.45]) {
      near(front(x, h).depth, 0.41)
      near(front(x, h + 0.22).depth, 0.49)
      for (const side of [-1, 1]) {
        near(front(x + side * 0.8, h).depth, 0.32)
        near(front(x + side * 1.08, h).depth, 0.49)
      }
    }
    near(front(x, 10.8).depth, 0.18)
  }
  const shaft = 51.25 + 5.05 / 2
  // The collar curves back at the sides; the upper leaf stands proud of it.
  assert.ok(front(shaft + 0.55, 17.92).depth > front(shaft, 17.92).depth + 0.17)
  assert.ok(front(shaft + 0.55, 18.91).depth < -1.05)
})

test('260 Eastern Parkway: packed extent and triangle budget', () => {
  assert.ok(index.length / 3 < 12000)
  for (const { x, y, z } of points) {
    assert.ok(y >= -0.56 && y <= 29.89)
    assert.ok(x > -0.09 && x < 102.5 && z >= -7.3 && z <= 47.21)
  }
  assertTriangleAreas(points, index, 1e-9, 'collapsed triangle')
})

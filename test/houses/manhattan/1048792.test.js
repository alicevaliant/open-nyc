import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, inwardPoints, meshProbe } from '../../../support/house-mesh.js'
import { draw } from '../../../src/houses/manhattan/1048792.js'
import spec from '../../../surveys/1048792.json' with { type: 'json' }

const { position, index, detail } = packHouse(draw, spec)
// Recover the study frame from packed city vertices. Positive z is into the lot.
const points = inwardPoints(position, spec.ring)

const probe = meshProbe(points, index, detail, (p, kind) => ({ depth: p.z, height: p.y, kind }))
const front = (x, h) => probe([x, h, -3], [0, 0, 1])
const top = (x, d) => probe([x, 150, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('225 East 86th: front terrace, shoulder, high roof, rear steps and raised tank', () => {
  assert.ok(index.length / 3 <= 12000 && position.every(Number.isFinite))
  for (const [d, h] of [[1, 18.16], [3.9, 38.8], [8, 44.33], [17, 40.4], [21, 37.45], [27, 4.43]])
    near(top(4, d).height, h)
  near(top(10, 3.95).height, 44.33)
  near(top(17, 8.7).height, 62.8)
  assert.equal(top(10, -0.6), undefined)
})

test('staggered glazed stacks, three upper arch heads and three lower transoms', () => {
  for (const h of [26.6, 32, 37.1]) {
    near(front(7.8, h).depth, 2.13)
    assert.ok(front(17.1, h).depth > 2.7)
  }
  for (const h of [23.4, 28.9, 34.2]) {
    near(front(17.1, h).depth, 2.13)
    assert.ok(front(7.8, h).depth > 2.7)
  }
  for (const x of [7.23, 9.69, 12.15]) assert.equal(front(x + 0.26, 42.25).kind, 9.375)
  for (const x of [3.55, 8.15, 12.75]) {
    assert.equal(front(x + 0.3, 6.16).kind, 9.375)
    assert.equal(front(x + 1.7, 6.16).kind, 0)
  }
})

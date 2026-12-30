import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, inwardPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { draw } from '../../../src/houses/manhattan/1001238.js'
import spec from '../../../surveys/1001238.json' with { type: 'json' }

const { position, index, detail } = packHouse(draw, spec)
// Recover the study frame from packed city vertices. Positive z is into the lot.
const points = inwardPoints(position, spec.ring)

const probe = meshProbe(points, index, detail, (p, kind) => ({ depth: p.z, height: p.y, kind }))
const front = (x, h) => probe([x, h, -3], [0, 0, 1])
const top = (x, d) => probe([x, 40, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('St Peter’s: broad gabled roof with a high cross near the front ridge', () => {
  for (const [x, d, y] of [[13.43, 1.63, 24.79], [12.4, 1.62, 23.76], [13.43, 22, 19.33],
    [5, 12, 17.01], [22, 26, 16.85]]) {
    const hit = top(x, d)
    assert.ok(Math.abs(hit.height - y) < 0.035, `${hit.height} near ${y}`)
    if (d > 2) assert.equal(hit.kind, 5)
  }
  assert.equal(top(26.5, 37.15), undefined)
  assert.equal(top(0.5, 36.83), undefined)
})

test('six columns stand well forward of three portals, above the broad stair', () => {
  for (const x of [1.48, 6.26, 11.04, 15.83, 20.61, 25.39]) {
    assert.ok(Math.abs(front(x, 6.1).depth - 0.8) < 0.01)
    near(front(x, 13.1).depth, 0.8)
  }
  for (const x of [8.5, 13.6, 18.3]) assert.ok(front(x, 4).depth > 5.45)
  assert.ok(front(13.6, 8.17).depth > 5.45)
  near(front(8.5, 8.17).depth, 5.24)
  for (let i = 0; i < 11; i++) near(probe([12, 4, 0.26 - i * 0.263], [0, -1, 0]).height, 2.05 * (11 - i) / 12)
  assert.equal(top(12, -2.56), undefined)
})

test('Church Street: all six tall lights are recessed, with pale panels above', () => {
  const side = (y, d) => probe([30, y, d], [-1, 0, 0])
  for (const d of [10.19, 14.38, 18.53, 22.75, 26.8, 30.93]) {
    assert.equal(side(6.14, d).kind, 9.375)
    assert.equal(side(11.18, d).kind, 0)
    assert.equal(side(6.14, d + 1.2).kind, 0)
  }
})

test('packed study is finite and fits the illustrated budget without collapsed triangles', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 12000 * 3)
  assertTriangleAreas(points, index, 1e-9)
})

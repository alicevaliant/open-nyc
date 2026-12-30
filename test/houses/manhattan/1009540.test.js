import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, inwardPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { draw } from '../../../src/houses/manhattan/1009540.js'
import spec from '../../../surveys/1009540.json' with { type: 'json' }

const { position, index, detail } = packHouse(draw, spec)
// Recover the study frame from packed city vertices. Positive z is into the lot.
const points = inwardPoints(position, spec.ring)

const probe = meshProbe(points, index, detail, (p, kind) => ({ depth: p.z, height: p.y, kind }))
const front = (x, h) => probe([x, h, -3], [0, 0, 1])
const top = (x, d) => probe([x, 40, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('Ascension: the bell tower has four high finials above the nave, aisles and low wing', () => {
  near(top(3, 3).height, 27.78)
  for (const x of [0.37, 6.3]) for (const d of [0.45, 6.68]) near(top(x, d).height, 34.18)
  for (const [x, d, y] of [[3.4, 25, 17.74], [8, 18, 16.62], [-5, 16, 10.68], [12, 11, 10.71], [17, 26, 3.69]]) {
    const hit = top(x, d)
    assert.ok(Math.abs(hit.height - y) < 0.02)
    assert.equal(hit.kind, 5)
  }
  assert.equal(top(17, 9), undefined)
})

test('Fifth Avenue: triple lights beneath the louvres; seven clerestory bays on West 10th', () => {
  for (const x of [1.76, 3.36, 4.92]) assert.equal(front(x, 9.23).kind, 9.375)
  assert.equal(front(3.37, 12.55).kind, 9.375)
  assert.notEqual(front(1.76, 12.55).kind, 9.375)
  for (const x of [1.9, 2.86, 3.82, 4.78]) near(front(x, 18.67).depth, -0.02)
  for (const d of [9.36, 13.74, 18.06, 22.46, 26.81, 31.15, 35.32]) {
    const side = probe([-10, 13.11, d], [1, 0, 0])
    assert.equal(side.kind, 9.375)
  }
})

test('packed study is finite and fits the illustrated budget without collapsed triangles', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 12000 * 3)
  assertTriangleAreas(points, index, 1e-9)
})

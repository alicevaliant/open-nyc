import test from 'node:test'
import assert from 'node:assert/strict'
import { inwardPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { Batch } from '../../../src/tiles.js'
import { draw } from '../../../src/houses/manhattan/1047486.js'
import spec from '../../../surveys/1047486.json' with { type: 'json' }

const mesh = new Batch()
draw(mesh, spec)
const { position, index, detail } = mesh.pack()
// Recover the study frame from packed city vertices. Positive z is into the lot.
const points = inwardPoints(position, spec.ring)

const probe = meshProbe(points, index, detail, (p, kind) => ({ depth: p.z, height: p.y, kind }))
const front = (x, h) => probe([x, h, -7], [0, 0, 1])
const top = (x, d) => probe([x, 80, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('All Souls: laser ridge, cross roof, annex, setback and narrowing spire', () => {
  near(top(9.39, 22).height, 17.82)
  near(top(4.39, 22).height, 15.43)
  near(top(2.2, 4.53).height, 16.13)
  near(top(2.2, 2.53).height, 14.99)
  near(top(26.23, 25).height, 14.17)
  near(top(23.2, 33).height, 20.46)
  assert.equal(top(23, 14), undefined)
  near(top(10.415, 4.53).height, 53.25)
  near(Math.max(...points.map(p => p.y)), 64.7)
})

test('All Souls: recessed door, pilaster, fanlights and round window', () => {
  near(front(9.32, 9.8).depth, 0.9)
  near(front(9.32, 11.2).depth, 0)
  near(front(9.72, 2.1).depth, 0.44)
  near(front(4.81, 3.8).depth, -0.28)
  assert.equal(front(9.51, 22.34).kind, 9.375)
  assert.equal(front(9.64, 30.13).kind, 9.375)
  for (const d of [5.34, 12.54]) {
    const hit = probe([25, 7.61, d], [-1, 0, 0])
    assert.equal(hit.kind, 9.375)
  }
})

test('All Souls: low lights recessed behind stone jambs and overhanging heads', () => {
  for (const t of [-1, 1]) {
    const x = 9.32 + t * 7.42
    near(front(x, 2.05).depth, 0.2)
    assert.equal(front(x, 2.05).kind, 9.375)
    near(front(x + 0.49, 2.05).depth, -0.09)
    near(front(x, 3.25).depth, -0.2)
  }
})

test('All Souls: projecting jambs and paired open scrolls inside the shadow arch', () => {
  for (const t of [-1, 1]) {
    near(front(9.32 + t * 1.83, 3).depth, 0.19)
    near(front(9.32 + t * 0.9, 8.64).depth, 0.2)
    near(front(9.32 + t * 0.94, 7.1).depth, 0.32)
    near(front(9.32 + t * 1.27, 7.1).depth, 0.9)
  }
  near(front(9.32, 9.1).depth, 0.193)
})

test('All Souls: paired tower piers stand proud of the window field and carry a pale course', () => {
  for (const t of [-1, 1]) {
    near(front(9.33 + t * 2.7, 23).depth, 0.35)
    near(front(9.33 + t * 3.1, 23).depth, 0.16)
    near(front(9.33 + t * 3.1, 26.12).depth, 0.11)
    near(front(9.33 + t * 3.1, 26.5).depth, 0.22)
  }
})

test('BIN 1047486: finite, non-degenerate packed mesh within the study budget', () => {
  assert.ok(index.length <= 12000 * 3)
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})

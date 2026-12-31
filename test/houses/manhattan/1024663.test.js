import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, inwardPoints, meshProbe } from '../../../support/house-mesh.js'
import { draw } from '../../../src/houses/manhattan/1024663.js'
import spec from '../../../surveys/1024663.json' with { type: 'json' }

const { position, index, detail } = packHouse(draw, spec)
// Recover the study frame from packed city vertices. Positive z is into the lot.
const points = inwardPoints(position, spec.ring)

const probe = meshProbe(points, index, detail, (p, kind) => ({ depth: p.z, height: p.y, kind }))
const front = (x, h) => probe([x, h, -1], [0, 0, 1])
const top = (x, d) => probe([x, 120, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('42nd Street: three deep glazed strips between outer lights, divided arches and frieze', () => {
  assert.ok(index.length < 36000)
  for (const x of [7.72, 12.38, 17.04]) {
    near(front(x, 10.45).depth, 0.43)
    near(front(x, 12.92).depth, -0.12)
    near(front(x + 0.51, 14.6).depth, 0.32)
    near(front(x, 34.83).depth, 0.13)
    for (const y of [19.17, 34.83, 42.11, 61.22, 64.13]) {
      const pane = front(x - 0.44, y)
      near(pane.depth, 0.41)
      assert.equal(pane.kind, 9.375)
    }
    near(front(x + 0.31, 73.62).depth, 0.31)
  }
  for (const x of [2.68, 22.02]) {
    near(front(x, 23.14).depth, 0.23)
    near(front(x, 41.06).depth, 0)
  }
})

test('42nd Street: relief in six lunettes, inset spandrels and short lights above them', () => {
  for (const x of [7.72, 12.38, 17.04]) {
    for (const a of [x - 0.92, x + 0.92]) {
      near(front(a, 16.23).depth, -0.18)
      near(front(a + 0.42, 16.23).depth, -0.04)
    }
    for (const dx of [-0.42, 0.42]) {
      near(front(x + dx, 19.64).depth, 0.21)
      near(front(x + dx, 20.2).depth, 0.35)
      near(front(x + dx, 20.64).depth, 0.21)
      const transom = front(x + dx, 20.96)
      near(transom.depth, 0.41)
      assert.equal(transom.kind, 9.375)
      near(front(x + dx, 21.3).depth, 0.21)
    }
  }
  for (const x of [10.05, 14.71]) near(front(x, 12.1).depth, -0.06)
  for (const x of [5.39, 19.37]) near(front(x, 12.1).depth, 0)
})

test('42nd Street: shoulder at the measured plane, center stops at 82 m map seam', () => {
  for (const x of [2, 21.6]) {
    near(top(x, 4).height, 80.01)
    near(top(x, 25).height, 80.01)
    near(top(x, 0.1).height, 80.74)
  }
  near(top(12.4, 15).height - 0.68, 82)
  assert.equal(top(21, 31), undefined)
  assert.equal(top(12, -2.2), undefined)
})

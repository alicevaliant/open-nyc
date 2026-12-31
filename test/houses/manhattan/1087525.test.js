import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/manhattan/1087525.js'
import spec from '../../../surveys/1087525.json' with { type: 'json' }

const { position, index, detail } = packHouse(draw, spec)
// Actual street edge, depth increasing toward the back.
const points = [], span = Math.hypot(-34, -19)
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - (4387 * TILE) / 4096
  const z = position[i + 2] + (6220 * TILE) / 4096
  points.push(new Vector3((-34 * x - 19 * z) / span, position[i + 1] + 0.68, (-19 * x + 34 * z) / span))
}

const probe = meshProbe(points, index, detail, (p, kind) => ({ depth: p.z, height: p.y, kind }))
const front = (x, h) => probe([x, h, -3], [0, 0, 1])
const top = (x, d) => probe([x, 60, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('242 East 25th Street: finite pack within the individual study budget', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length / 3 < 12000)
  assertTriangleAreas(points, index, 1e-9)
})

test('242 East 25th: nine three-bay rows; left entry, segmented doors and round pier', () => {
  for (const x of [3.3, 9.27, 14.65]) {
    for (const h of [6.4, 9.23, 12.05, 14.85, 17.68, 20.46, 23.31, 26.15, 29.02]) {
      const light = front(x, h - 1)
      assert.equal(light.kind, 9.375)
      near(light.depth, 0.194)
      near(front(x, h - 2.2).depth, 0.17)
      near(front(x, h - 2.32).depth, -0.057)
    }
  }
  near(front(2.5, 1.2).depth, 0.44)
  near(front(5.45, 1.2).depth, 0)
  for (const x of [8.75, 14.22]) {
    near(front(x, 1.11).depth, 0.51)
    near(front(x, 1.3).depth, 0.39)
  }
  near(front(11.61, 1.28).depth, -0.09)
  near(front(14.1, 31.5).depth, 4.18)
  near(front(14.1, 32.9).depth, -0.04)
  near(front(11.8, 31.5).depth, -0.2)
})

test('242 East 25th: raised stiles flank the grille; two high lights have opaque lower bands', () => {
  for (const h of [6.4, 29.02]) {
    for (const x of [13.42, 15.57]) {
      near(front(x, h - 1).depth, 0.11)
      near(front(x, h - 2).depth, 0.11)
    }
    for (const x of [12.95, 16.1]) {
      assert.equal(front(x, h - 2).kind, 9.375)
      near(front(x, h - 1.73).depth, 0.08)
    }
    near(front(14.5, h - 1.73).depth, 0.08)
  }
  // Enter the first stile from the side and the rail from above, behind their front faces.
  near(probe([13.22, 5.4, 0.1], [1, 0, 0.2]).depth, 0.13)
  near(probe([14.55, 4.87, 0.05], [0, -1, 0.4]).depth, 0.11)
  // At the steps a broad triplet sits beside a single banded light.
  near(front(2.31, 30.6).depth, 0.11)
  for (const [x, h] of [[8.3, 31.64], [2.5, 34.35]]) {
    assert.equal(front(x, h - 1).kind, 9.375)
    assert.equal(front(x, h - 1.95).kind, 0)
    near(front(x, h - 1.95).depth, 0.16)
  }
  for (const x of [5.1, 6.9]) assert.equal(front(x, 32.4).kind, 9.375)
})

test('242 East 25th: two roof steps behind the street, three bulkheads and split rear', () => {
  for (const [x, d, h] of [[3, 0.12, 36.03], [3, 2, 35.45], [9, 2, 32.6], [14, 2, 29.64],
    [16, 6, 38.38], [2, 10, 46.96], [6.1, 9, 45.13], [10, 11, 41.08], [4, 15, 38.38],
    [3, 19.5, 29.52], [15, 19.5, 26.5]]) near(top(x, d).height, h)
  assert.equal(top(7, -0.4), undefined)
  assert.equal(top(9, 21), undefined)
  assert.equal(top(17.55, 20.55), undefined)
})

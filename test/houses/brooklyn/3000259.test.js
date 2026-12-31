import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, inwardPoints, meshProbe } from '../../../support/house-mesh.js'
import { draw } from '../../../src/houses/brooklyn/3000259.js'
import spec from '../../../surveys/3000259.json' with { type: 'json' }

const { position, index, detail } = packHouse(draw, spec)
// Recover the study frame from packed city vertices. Positive z is into the lot.
const points = inwardPoints(position, spec.ring)

const probe = meshProbe(points, index, detail, (p, kind) => ({ depth: p.z, height: p.y, kind }))
const front = (x, h) => probe([x, h, -3], [0, 0, 1])
const top = (x, d) => probe([x, 170, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('340 Jay: lower court, raised roof plant and projecting room stop at the mapped tower', () => {
  assert.ok(index.length <= 36000)
  near(top(24, 10).height, 26.85)
  near(top(10, 22).height, 32.46)
  near(top(30, 34).height, 13.16)
  near(top(66, 2.6).height, 9.91)
  assert.equal(top(60, 38), undefined)
})

test('Adams: three ribbon banks, post line and lobby behind the clear drive', () => {
  for (const x of [46.37, 55.32, 64.44]) assert.equal(front(x, 7.8).kind, 9.375)
  near(front(65.25, 2.24).depth, 4.09)
  near(front(62.8, 2.24).depth, 7.97)
  near(probe([62.8, 1, 2.4], [0, 1, 0]).height, 4.3)
  assert.equal(front(69.5, 15.5).kind, 9.375)
})

test('Adams: recessed ribbon lights, half-shaded return pair and three single lights above', () => {
  function elevation(edge) {
    const wall = inwardPoints(position, spec.ring.slice(edge))
    const hit = meshProbe(wall, index, detail)
    return (x, y) => hit([x, y, -1], [0, 0, 1])
  }
  const west = elevation(4), south = elevation(5)
  for (const start of [0.9, 9.85, 18.97]) {
    for (let i = 0; i < 5; i++) {
      const x = start + 1.28 * i
      near(west(x + 0.64, 7.5).z, 0.045)
      assert.equal(west(x + 0.64, 7.5).kind, 9.375)
      assert.ok(west(x, 7.5).z < 0)
    }
  }
  near(south(1.1, 6.8).z, 0)
  near(south(2.85, 6.8).z, -0.1)
  for (const x of [2, 3.5]) {
    near(south(x, 6.8).z, 0.085)
    assert.equal(south(x, 6.8).kind, 9.375)
    assert.equal(south(x, 7.2).kind, 0)
  }
  for (const y of [12, 15.4, 18.8]) {
    assert.equal(south(13.7, y).kind, 9.375)
    assert.equal(south(12, y).kind, 0)
    assert.equal(south(13.7, y - 1).kind, 0)
  }
})

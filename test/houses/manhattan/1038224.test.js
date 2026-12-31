import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, outwardPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { draw } from '../../../src/houses/manhattan/1038224.js'
import spec from '../../../surveys/1038224.json' with { type: 'json' }

const { position, detail, index } = packHouse(draw, spec)
const points = outwardPoints(position, spec.ring)
const cast = meshProbe(points, index, detail, (p, kind) => ({ h: p.y, z: p.z, kind }))
const roof = (x, d) => cast([x, 40, -d], [0, -1, 0])
const front = (x, h) => cast([x, h, 2], [0, 0, -1])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('1038224: packed survey stays finite and within street mesh budget', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length > 0 && index.length <= 36000)
  assertTriangleAreas(points, index, 1e-9, 'face')
})

test('219 East 49th: two open loggias alternate with five-light ribbons', () => {
  for (const h of [4.84, 11.16]) {
    near(front(2.72, h).z, -1.27)
    near(front(0.24, h + 0.025).z, 0)
  }
  for (const h of [7.87, 14.07]) {
    for (const x of [1.72, 2.26, 2.8, 3.34, 3.88]) {
      const pane = front(x, h)
      near(pane.z, -0.17)
      assert.equal(pane.kind, 9.375)
    }
    near(front(0.812, h + 0.034).z, -0.07)
  }
  near(front(2.31, 4.31).z, 0.003)
  near(front(1.3, 0.415).z, 0.6)
  assert.ok(front(3.97, 0.415).z < 0.45)
  near(front(4.76, 1.04).z, -0.357)
  assert.equal(front(5.31, 2.09).kind, 9)
})

test('219 East 49th: four recessed lights under the lower loggia transom only', () => {
  for (const x of [1.78, 2.47, 3.16, 3.85]) {
    const pane = front(x, 4.74)
    assert.equal(pane.kind, 9.375)
    near(pane.z, -1.27)
    assert.equal(front(x, 5.41).kind, 0)
    assert.equal(front(x, 10.99).kind, 0)
  }
  for (const x of [1.47, 2.13, 2.81, 3.5, 4.16]) near(front(x, 4.74).z, -1.175)
  for (const x of [1.2, 4.4]) assert.equal(front(x, 4.74).kind, 0)
  near(front(3.86, 5.24).z, -1.175)
})

test('219 East 49th: highest ribbon has a stepped projecting hood', () => {
  near(front(2.52, 14.95).z, 0.17)
  near(front(2.52, 15.01).z, 0.33)
  near(front(2.52, 15.07).z, 0.348)
})

test('219 East 49th: the recorded overall height belongs at the rear', () => {
  near(roof(1, 0.1).h, 16.37)
  near(roof(1, 1.8).h, 16.965)
  near(roof(5, 1.8).h, 16.985)
  near(roof(3, 1.8).h, 15.945)
  near(roof(3, 13).h, 15.771)
  near(roof(3, 14).h, 18.6)
  near(roof(5.92, 19).h, 18.6)
  assert.equal(roof(0.16, 19), undefined)
  assert.equal(roof(3, 19.3), undefined)
  assert.equal(roof(2, -0.75), undefined)
})

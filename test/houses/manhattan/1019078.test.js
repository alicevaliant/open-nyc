import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, outwardPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { draw } from '../../../src/houses/manhattan/1019078.js'
import spec from '../../../surveys/1019078.json' with { type: 'json' }

const { position, detail, index } = packHouse(draw, spec)
const points = outwardPoints(position, spec.ring)
const cast = meshProbe(points, index, detail, (p, kind) => ({ h: p.y, z: p.z, kind }))
const roof = (x, d) => cast([x, 40, -d], [0, -1, 0])
const front = (x, h) => cast([x, h, 2], [0, 0, -1])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('57 Park Avenue: finite nondegenerate packed faces', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 36000)
  assertTriangleAreas(points, index, 1e-9, 'face')
})

test('57 Park: mansard, raised blocks, rear return and narrow tail', () => {
  for (const [x, d, h] of [[3, 2, 21.83], [3, 8, 24.395], [5, 9, 28.59], [5, 14, 27.22],
    [4, 19, 24.29], [1, 23, 24.41]]) {
    near(roof(x, d).h, h)
    assert.equal(roof(x, d).kind, 5)
  }
  assert.equal(roof(4, 22), undefined)
})

test('57 Park: two windows and a deeper right entry, three arched lights above the balcony', () => {
  near(front(6.53, 2.2).z, -0.37)
  near(front(1.85, 2.2).z, -0.215)
  for (const x of [1.62, 3.96, 6.3]) {
    for (const y of [6.7, 10.76, 15.73, 19.05]) assert.equal(front(x + 0.21, y).kind, 9.375)
    assert.equal(front(x + 0.62, 16.14).kind, 0)
  }
  near(front(3.1, 5.07).z, 0.92)
  near(front(3.1, 14.2).z, 0.515)
})

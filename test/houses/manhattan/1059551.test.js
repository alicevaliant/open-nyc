import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, outwardPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { draw } from '../../../src/houses/manhattan/1059551.js'
import spec from '../../../surveys/1059551.json' with { type: 'json' }

const { position, detail, index } = packHouse(draw, spec)
const points = outwardPoints(position, spec.ring)
const cast = meshProbe(points, index, detail, (p, kind) => ({ h: p.y, z: p.z, kind }))
const roof = (x, d) => cast([x, 40, -d], [0, -1, 0])
const front = (x, h) => cast([x, h, 2], [0, 0, -1])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('1059551: packed survey stays finite and within street mesh budget', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length > 0 && index.length <= 36000)
  assertTriangleAreas(points, index, 1e-9, 'face')
})

test('St. Joseph: the long nave gives way to a higher cross gable and a stepped west wing', () => {
  for (const [x, d, h] of [[6.19, 10, 11.335], [10, 10, 9.564], [2, 26, 11.537], [10, 30.023, 14.054],
    [-2, 24, 7.969], [-2, 32, 5.71]]) {
    near(roof(x, d).h, h)
    assert.equal(roof(x, d).kind, 5)
  }
  assert.equal(roof(-2, 18), undefined)
  assert.equal(roof(11, 39), undefined)
})

test('St. Joseph: recessed fanlights, projecting bell tower, cross and steps', () => {
  for (const x of [2.11, 11.11]) {
    near(front(x + 0.19, 5.88).z, -0.48)
    near(front(x + 0.19, 7.07).z, 0)
    near(roof(x, -1.28).h, 0.1775)
  }
  near(front(6.47, 8.51).z, 1.7)
  near(front(6.47, 14.69).z, 1.89)
  near(roof(6.21, 0.11).h, 21.57)
  near(roof(6.17, 30.18).h, 16.8)
  near(roof(6.21, -3.13).h, 0.1775)
  assert.equal(roof(6.21, -3.54), undefined)
})

test('Morningside Avenue: seven nave lights and the triple crossing group', () => {
  const east = (d, h) => cast([16, h, -d], [-1, 0, 0])
  for (const d of [0.84, 3.59, 7.29, 11.39, 15.2, 19.41, 23.18]) {
    assert.equal(east(d + 0.17, 3.6).kind, 9.375)
    assert.equal(east(d + 0.17, 6.65).kind, 0)
  }
  for (const d of [27.65, 30.02, 32.54]) assert.equal(east(d + 0.21, 7.25).kind, 9.375)
})

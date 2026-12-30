import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, outwardPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { draw } from '../../../src/houses/manhattan/1059332.js'
import spec from '../../../surveys/1059332.json' with { type: 'json' }

const { position, detail, index } = packHouse(draw, spec)
const points = outwardPoints(position, spec.ring)
const cast = meshProbe(points, index, detail, (p, kind) => ({ h: p.y, z: p.z, kind }))
const roof = (x, d) => cast([x, 100, -d], [0, -1, 0])
const front = (x, h) => cast([x, h, 2], [0, 0, -1])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('1059332: packed survey stays finite and within street mesh budget', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length > 0 && index.length <= 36000)
  assertTriangleAreas(points, index, 1e-9, 'face')
})

test('St Nicholas: the tall hip steps down to the courtyard deck', () => {
  near(roof(12, 3.91).h, 24.865)
  near(roof(12, 7.80).h, 28.412)
  near(roof(12, 9).h, 24.73)
  near(roof(30.69, 0).h, 29.674)
  assert.equal(roof(12, 26), undefined)
})

test('St Nicholas: paired entries, recessed lights, arched triple and dormer', () => {
  for (const x of [29.1, 32.75]) near(front(x, 2.7).z, -0.48)
  near(front(30.68, 2.7).z, 0)
  for (const x of [41.21, 42.94, 44.67]) {
    near(front(x, 18.92).z, -0.15)
    assert.equal(front(x, 18.92).kind, 9.375)
    near(front(x, 19.57).z, 0)
  }
  near(front(41.7, 23.2).z, 0.01)
})

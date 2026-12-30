import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, outwardPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { draw } from '../../../src/houses/manhattan/1057054.js'
import spec from '../../../surveys/1057054.json' with { type: 'json' }

const { position, detail, index } = packHouse(draw, spec)
const points = outwardPoints(position, spec.ring)
const cast = meshProbe(points, index, detail, (p, kind) => ({ h: p.y, z: p.z, kind }))
const roof = (x, d) => cast([x, 60, -d], [0, -1, 0])
const front = (x, h) => cast([x, h, 2], [0, 0, -1])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('240 Riverside Drive: finite nondegenerate packed faces', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 36000)
  assertTriangleAreas(points, index, 1e-9, 'face')
})

test('Riverside wedge: roof steps, inset tank and narrow end', () => {
  near(roof(6, 2).h, 39.89)
  near(roof(24, 5).h, 43)
  near(roof(18, 8).h, 47.08)
  near(roof(16.36, 3.81).h, 49.16)
  assert.equal(roof(4, 8), undefined)
})

test('Riverside: paired recessed sash give way to a deeper entry and raised relief belt', () => {
  for (const x of [3.74, 15.43, 17.26, 29.22]) {
    const glass = front(x, 14.53)
    assert.ok(glass.kind > 9.125)
    near(glass.z, -0.168)
  }
  near(front(16.35, 14.53).z, 0)
  near(front(15.48, 1.6).z, -0.47)
  assert.ok(front(24.56, 7).z > 0.15)
  assert.ok(front(16.37, 41.1).kind > 9.125)
})

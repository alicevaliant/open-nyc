import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, outwardPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { draw } from '../../../src/houses/manhattan/1080084.js'
import spec from '../../../surveys/1080084.json' with { type: 'json' }

const { position, detail, index } = packHouse(draw, spec)
const points = outwardPoints(position, spec.ring)
const cast = meshProbe(points, index, detail, (p, kind) => ({ h: p.y, z: p.z, kind }))
const roof = (x, d) => cast([x, 40, -d], [0, -1, 0])
const front = (x, h) => cast([x, h, 2], [0, 0, -1])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('393 Lafayette Street: finite nondegenerate packed faces', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 36000)
  assertTriangleAreas(points, index, 1e-9, 'face')
})

test('Lafayette arcades: deep reveals, middle entry, wing sash and intervening brick', () => {
  for (const x of [9.1, 15.13, 21.17]) {
    near(front(x, 18.4).z, -0.66)
    assert.equal(front(x, 18.4).kind, 9.375)
  }
  near(front(12.5, 18.4).z, 0)
  near(front(2.81, 25.26).z, -0.255)
  near(front(15.92, 2.05).z, -0.5)
  near(roof(15.6, -2.43).h, 1.54 * 4 / 9)
})

test('De Vinne: shallow gable, roof block and notched rear', () => {
  near(roof(15.47, 6).h, 29.81)
  near(roof(5, 4).h, 28.498)
  near(roof(28, 13).h, 31.93)
  near(roof(2, 20).h, 32.98)
  assert.equal(roof(6, 20), undefined)
})

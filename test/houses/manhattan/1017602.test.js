import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, outwardPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { draw } from '../../../src/houses/manhattan/1017602.js'
import spec from '../../../surveys/1017602.json' with { type: 'json' }

const { position, detail, index } = packHouse(draw, spec)
const points = outwardPoints(position, spec.ring)
const cast = meshProbe(points, index, detail, (p, kind) => ({ h: p.y, z: p.z, kind }))
const roof = (x, d) => cast([x, 90, -d], [0, -1, 0])
const front = (x, h) => cast([x, h, 2], [0, 0, -1])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('455 Fifth Avenue: finite nondegenerate packed faces', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 36000)
  assertTriangleAreas(points, index, 1e-9, 'face')
})

test('455 Fifth Avenue: thirteen recessed upper lights, asymmetric entrance and deep crown', () => {
  for (const x of [2.6, 4.6, 6.7, 10.4, 12.62, 14.9, 18.6, 20.7, 22.8, 26.4, 28.3, 30.2, 32.1]) {
    for (const y of [13.1, 17.6, 22.3, 27.7]) {
      const p = front(x, y)
      near(p.z, -0.22)
      assert.equal(p.kind, 9.375)
    }
  }
  near(front(12.1, 2).z, -0.83)
  near(front(12.1, 5.63).z, 0.36)
  near(front(3, 31.6).z, 0.82)
  near(front(5.3, 11.8).z, 0.47)
})

test('455 Fifth Avenue: return lights, roof steps and clear service notch', () => {
  for (const d of [9.8, 15.58, 21.35, 27.12]) {
    assert.equal(cast([-2, 13.1, -d], [1, 0, 0]).kind, 9.375)
  }
  near(roof(6, 7).h, 29.78)
  near(roof(11, 20).h, 41.76)
  near(roof(24, 24).h, 46.67)
  near(roof(22, 42).h, 33.22)
  assert.equal(roof(34, 40), undefined)
})

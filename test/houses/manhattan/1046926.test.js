import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, outwardPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { draw } from '../../../src/houses/manhattan/1046926.js'
import spec from '../../../surveys/1046926.json' with { type: 'json' }

const { position, detail, index } = packHouse(draw, spec)
const points = outwardPoints(position, spec.ring)
const cast = meshProbe(points, index, detail, (p, kind) => ({ h: p.y, z: p.z, kind }))
const roof = (x, d) => cast([x, 64, -d], [0, -1, 0])
const front = (x, h) => cast([x, h, 8], [0, 0, -1])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('1067 Fifth Avenue: finite nondegenerate packed faces', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length < 36000)
  assertTriangleAreas(points, index, 1e-9, 'face')
})

test('1067 Fifth Avenue: front ridge, flat roof, stepped core and notch in the T', () => {
  near(roof(5.1, 1.5).h, 46.24)
  near(roof(8, 7).h, 43.63)
  near(roof(5.61, 15).h, 50.36)
  near(roof(7.8, 18).h, 51.75)
  near(roof(4, 24).h, 46.52)
  assert.equal(roof(1, 24), undefined)
})

test('1067 Fifth Avenue: paired panes, turned shoulders, alternating balconies and canopy', () => {
  for (const x of [3.36, 7.6, 11.84]) {
    for (const y of [8, 11.5, 14.5, 18, 21.5, 25, 28.1, 31.4, 34.9, 41.1]) {
      for (const offset of [-0.52, 0.52]) assert.equal(front(x + offset, y).kind, 9.375)
    }
    near(front(x, 14.5).z, 0.092)
  }
  near(front(3.36, 17.14).z, 0.56)
  near(front(7.6, 30.52).z, 0.74)
  near(front(7.6, 2.67).z, 4.72)
  near(front(8.73, 12.81).z, 0)
  near(front(8.73, 12.3).z, 0.03)
})

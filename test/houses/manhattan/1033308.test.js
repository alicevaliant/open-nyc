import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, outwardPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { draw } from '../../../src/houses/manhattan/1033308.js'
import spec from '../../../surveys/1033308.json' with { type: 'json' }

const { position, detail, index } = packHouse(draw, spec)
const points = outwardPoints(position, spec.ring)
const cast = meshProbe(points, index, detail, (p, kind) => ({ h: p.y, z: p.z, kind }))
const roof = (x, d) => cast([x, 75, -d], [0, -1, 0])
const front = (x, h) => cast([x, h, 2], [0, 0, -1])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.003, `${a} should be near ${b}`)

test('205 West 89th Street: finite nondegenerate packed faces', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 36000)
  assertTriangleAreas(points, index, 1e-9, 'face')
})

test('205 West 89th: lower court deck, open court, paired raised volumes and wrapped eaves', () => {
  for (const [x, d, h] of [[32, 7, 47.86], [32, 14, 43.8], [14, 33, 43.8], [50, 32, 43.8],
    [8, 14, 50.99], [55, 13, 50.92], [10, 44, 54.99], [54, 44, 54.95], [32, 0, 48.02], [65, 10, 48.02]]) {
    near(roof(x, d).h, h)
  }
  assert.equal(roof(32, 32), undefined)
  assert.equal(roof(32, -1.5), undefined)
})

test('205 West 89th: Broadway glazing, narrow lights, balcony and return', () => {
  for (const x of [3.06, 10.15, 26.94, 34.56, 41.49, 53.07, 60.27]) {
    near(front(x, 24.4).z, -2.25)
    assert.equal(front(x, 24.4).kind, 9.375)
  }
  near(front(53.4, 24.4).z, -2.06)
  near(front(46, 16.08).z, -0.97)
  near(front(60.1, 2.2).z, -2.48)
  assert.equal(cast([70, 24.4, -5.05], [-1, 0, 0]).kind, 9.375)
})

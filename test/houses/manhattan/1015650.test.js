import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, outwardPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { draw } from '../../../src/houses/manhattan/1015650.js'
import spec from '../../../surveys/1015650.json' with { type: 'json' }

const { position, detail, index } = packHouse(draw, spec)
const points = outwardPoints(position, spec.ring)
const cast = meshProbe(points, index, detail, (p, kind) => ({ h: p.y, z: p.z, kind }))
const roof = (x, d) => cast([x, 100, -d], [0, -1, 0])
const front = (x, h) => cast([x, h, 2], [0, 0, -1])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('220 Fifth Avenue: finite nondegenerate packed faces', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length < 36000)
  assertTriangleAreas(points, index, 1e-9, 'face')
})

test('220 Fifth Avenue: two elevated roofs either side of the central flat and its street skirt', () => {
  for (const [x, d, h] of [[5, 7, 82.33], [34, 8, 81.86], [18, 9, 74.08], [24, 13, 79.58]]) {
    near(roof(x, d).h, h)
  }
  near(roof(18, 2).h, 78.88)
  assert.equal(roof(14, 16), undefined)
  assert.equal(roof(16, -1.1), undefined)
})

test('220 Fifth Avenue: nine and four tall arched lights above eleven rows of paired sash', () => {
  for (const x of [2.75, 6.78, 11.03, 15.35, 19.65, 23.91, 28.09, 32.25, 36.12]) {
    for (let i = 0; i < 11; i++) near(front(x + 0.52, 15.3 + i * 3.715).z, -0.245)
    near(front(x + 0.42, 68.85).z, -0.25)
    near(front(x + 1.15, 69.18).z, 0)
    near(front(x, 59.38).z, 0.68)
  }
  for (const d of [2.42, 6.13, 10.11, 13.83]) {
    const at = (y) => cast([42, y, -d - 0.52], [-1, 0, 0])
    assert.equal(at(68.85).kind, 9.25)
    assert.equal(at(15.35).kind, 9.25)
  }
})

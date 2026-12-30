import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, outwardPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { draw } from '../../../src/houses/manhattan/1031230.js'
import spec from '../../../surveys/1031230.json' with { type: 'json' }

const { position, detail, index } = packHouse(draw, spec)
const points = outwardPoints(position, spec.ring)
const cast = meshProbe(points, index, detail, (p, kind) => ({ h: p.y, z: p.z, kind }))
const roof = (x, d) => cast([x, 100, -d], [0, -1, 0])
const front = (x, h) => cast([x, h, 2], [0, 0, -1])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('7 West 83rd Street: finite nondegenerate packed faces', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length < 36000)
  assertTriangleAreas(points, index, 1e-9, 'face')
})

test('West 83rd: low shoulders and gable ahead of a broad hall and east tower', () => {
  for (const [x, d, y] of [[4, 0.5, 19.4], [21.35, 0.2, 28.1], [13, 5, 23.37],
    [4, 11, 27.49], [24, 12, 29.72], [44, 16, 39.12], [44, 29, 10.98]]) {
    near(roof(x, d).h, y)
  }
  assert.equal(roof(44, 1), undefined)
})

test('West 83rd: deep nave lights, smaller wing openings and a single canopy', () => {
  for (const x of [13.3, 20.13, 26.96]) {
    near(front(x + 0.4, 6.4).z, -1.53)
    near(front(x + 0.4, 11.6).z, -1.53)
    near(front(x + 2.82, 6).z, 0.23)
    near(front(x, 14.3).z, 0)
  }
  for (const x of [4.83, 38.25]) {
    for (const y of [8.6, 12.4, 16.2]) near(front(x + 0.1, y).z, -0.21)
  }
  near(roof(38.25, -2.5).h, 3.7)
  assert.equal(roof(4.83, -2.5), undefined)
})

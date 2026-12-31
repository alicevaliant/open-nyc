import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, outwardPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { draw } from '../../../src/houses/manhattan/1035433.js'
import spec from '../../../surveys/1035433.json' with { type: 'json' }

const { position, detail, index } = packHouse(draw, spec)
const points = outwardPoints(position, spec.ring)
const cast = meshProbe(points, index, detail, (p, kind) => ({ h: p.y, z: p.z, kind }))
const roof = (x, d) => cast([x, 40, -d], [0, -1, 0])
const front = (x, h) => cast([x, h, 2], [0, 0, -1])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('5 East 48th Street: finite nondegenerate packed faces', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 36000)
  assertTriangleAreas(points, index, 1e-9, 'face')
})

test('5 East 48th Street: two corners, center parapet and separate roof levels', () => {
  for (const [x, d, h] of [[1.4, 0.55, 22.74], [7.8, 0.55, 22.74], [4.52, 0.22, 20.34],
    [5, 5, 19.4], [1.8, 10.6, 24.29], [1.5, 12.3, 25.27], [2, 18, 21.935],
    [5.6, 12, 19.266], [5.6, 18, 18.733], [1.1, 24, 14.31], [5.6, 24, 11.465]]) {
    near(roof(x, d).h, h)
  }
  assert.equal(roof(6.1, 26.5), undefined)
})

test('5 East 48th Street: arch profiles, balcony and divided upper lights', () => {
  for (const x of [1.14, 7.78]) {
    near(front(x, 8.1).z, -0.71)
    near(front(x + 0.65, 9.99).z, 0)
    assert.equal(front(x, 12.48).kind, 9.375)
    assert.equal(front(x - 0.23, 16.78).kind, 9.375)
  }
  near(front(4.45, 8.04).z, -0.87)
  near(front(4.45, 9.79).z, -0.87)
  near(front(4.45, 10.74).z, 0.903)
  near(front(4.45, 11.88).z, 0.88)
  for (const x of [2.95, 3.8, 4.98, 5.83]) near(front(x, 12.66).z, -0.218)
  for (const x of [3, 3.87, 4.76]) near(front(x + 0.115, 16.42).z, -0.218)
  near(roof(3.85, -3.1).h, 20.195)
})

test('5 East 48th Street: two arch steps continue down the jambs around one high light', () => {
  for (const [x, h, z] of [[2.70, 10.14, -0.29], [2.86, 9.99, -0.62]]) {
    near(front(x, 6.5).z, z)
    near(front(4.46, h).z, z)
  }
  for (const h of [6.5, 7.31]) {
    const light = front(4.46, h)
    assert.equal(light.kind, 9.375)
    near(light.z, -0.848)
  }
  near(front(4.60, 7.31).z, -0.756)
  near(front(4.46, 7.60).z, -0.87)
})

test('5 East 48th Street: three balcony openings over four stepped supports', () => {
  for (const x of [2.79, 3.90, 5.02, 6.14]) {
    near(front(x, 11.4).z, 0.853)
    near(front(x, 10.43).z, 0.64)
    near(front(x, 10.57).z, 0.87)
  }
  for (const x of [3.35, 4.46, 5.58]) near(front(x, 11.4).z, 0)
})

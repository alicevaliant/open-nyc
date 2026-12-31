import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, outwardPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { draw } from '../../../src/houses/brooklyn/3335929.js'
import spec from '../../../surveys/3335929.json' with { type: 'json' }

const { position, detail, index } = packHouse(draw, spec)
const points = outwardPoints(position, spec.ring)
const cast = meshProbe(points, index, detail, (p, kind) => ({ h: p.y, z: p.z, kind }))
const roof = (x, d) => cast([x, 40, -d], [0, -1, 0])
const front = (x, h) => cast([x, h, 2], [0, 0, -1])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('St. Ann and the Holy Trinity: finite nondegenerate packed faces', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length > 0 && index.length < 36000)
  assertTriangleAreas(points, index, 1e-9, 'face')
})

test('Montague Street: aisle and nave slopes meet beneath the pinnacle row', () => {
  for (const [d, expected] of [[2, 11.165], [9, 21.217], [11, 22.626], [13, 21.233], [20, 11.152]]) {
    near(roof(17, d).h, expected)
  }
  for (const x of [8.24, 12.14, 15.98, 19.77, 23.6, 27.45, 31.24]) near(roof(x, 4.35).h, 22.28)
  near(roof(4.31, 3.97).h, 23.25)
  near(roof(34.88, 3.97).h, 25)
})

test('Clinton Street: hip higher than corner shafts; cross, belt, tilting blades and pointed recess', () => {
  near(roof(39.35, 10.84).h, 35.55)
  near(roof(40.35, 10.84).h, 35.24)
  near(roof(42.85, 6.84).h, 34.65)
  const axis = 39.145
  for (const [y, z] of [[22.63, -6.505], [24.69, -6.5], [25, -6.924], [25.12, -7.027], [31.6, -7.28], [33.7, -6.74]]) {
    near(front(axis, y).z, z)
  }
  assert.equal(roof(40, 1), undefined)
  assert.equal(roof(40, 20), undefined)
})

test('Belfry: peaked copings project beyond the shaft and two mullions interrupt the louvre edges', () => {
  for (const x of [35.17, 43.12]) {
    near(front(x, 25.8).z, -5.79)
    near(front(x, 26.29).z, -5.69)
    near(front(x + 0.26, 26.29).z, -5.927)
  }
  const axis = 39.145, third = 1.79 / 3
  for (const u of [-2, 0, 2]) {
    near(front(axis + u * third, 25.39).z, -6.82)
    near(front(axis + u * third, 25.56).z, -6.997)
  }
  for (const u of [-1, 1]) {
    for (const y of [25.39, 25.56]) near(front(axis + u * third, y).z, -6.81)
  }
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, outwardPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { draw } from '../../../src/houses/manhattan/1046765.js'
import spec from '../../../surveys/1046765.json' with { type: 'json' }

const { position, detail, index } = packHouse(draw, spec)
const points = outwardPoints(position, spec.ring)
const cast = meshProbe(points, index, detail, (p, kind) => ({ h: p.y, z: p.z, kind }))
const roof = (x, d) => cast([x, 40, -d], [0, -1, 0])
const front = (x, h) => cast([x, h, 2], [0, 0, -1])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('52 East 83rd Street: finite nondegenerate packed faces', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length < 36001)
  assertTriangleAreas(points, index, 1e-9, 'face')
})


test('52 East 83rd: falling main roof, low rear extension and open notch', () => {
  near(roof(2, 2).h, 17.895)
  near(roof(5, 15).h, 17.3815)
  near(roof(5, 20).h, 10.463)
  assert.equal(roof(3, 20), undefined)
})

test('52 East 83rd: two three-bay rows, deep left entrance, unequal dormers and balcony', () => {
  for (const y of [7.76, 11.65]) {
    for (const x of [1.44, 3.86, 6.23]) {
      near(front(x, y).z, -0.24)
      near(front(x, y).kind, 9.375)
    }
  }
  near(front(1.02, 3.85).z, -0.333)
  for (const x of [3.85, 6.24]) near(front(x, 3.78).z, -0.24)
  near(front(1.42, 6.7).z, 0.91)
  for (const x of [1.41, 3.77, 6.1]) near(front(x, 15.43).z, 0.142)
  near(front(3.79, 16.25).kind, 9.375)
  near(front(2.9, 15.08).z, 0.69)
  near(roof(5.2, 0.4).h, 18.79)
  near(roof(1.23, -1.2).h, 2.47 - 2 * 2.47 / 14)
  near(roof(5, -3.32).h, 0.19)
})

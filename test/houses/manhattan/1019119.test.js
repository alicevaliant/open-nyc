import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, outwardPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { draw } from '../../../src/houses/manhattan/1019119.js'
import spec from '../../../surveys/1019119.json' with { type: 'json' }

const { position, detail, index } = packHouse(draw, spec)
const points = outwardPoints(position, spec.ring)
const cast = meshProbe(points, index, detail, (p, kind) => ({ h: p.y, z: p.z, kind }))
const roof = (x, d) => cast([x, 72, -d], [0, -1, 0])
const front = (x, h) => cast([x, h, 2], [0, 0, -1])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('59 Park Avenue: finite faces inside the individual study budget', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 36000)
  assertTriangleAreas(points, index, 1e-9, 'face')
})

test('Park Avenue: hip, ridge and low aisles leave the belfry to its own part', () => {
  near(roof(8.97, 10).h, 23.1875)
  near(roof(8.97, 16).h, 24.733)
  near(roof(6, 17).h, 24.733 - 2.97 * 0.475)
  near(roof(2, 15).h, 15.09)
  near(roof(-2, 4).h, 4.76)
  near(roof(-3.13, 23.93).h, 4.76)
  assert.equal(roof(-2, 10), undefined)
})

test('Park Avenue: gallery, portal folds and annex are distinct depth planes', () => {
  near(front(8.8, 16.1).z, 0.13)
  near(front(8.8, 7).z, 0.054)
  assert.ok(front(8.8, 12.85).z > 0.35)
  near(front(-1.2, 2).z, -0.95)
})

test('Park Avenue: narrow side door below a lintel and recessed stone lunette', () => {
  near(front(-1.8, 2.35).z, -0.79)
  near(front(-1.8, 2.8).z, -0.98)
  for (const s of [-1, 1]) {
    for (const r of [0.85, 1.16]) near(front(-1.5 + s*r, 1.5).z, -0.635)
    near(front(-1.5 + s, 2.52).z, -0.53)
    for (const [r, z] of [[2.96, 0.355], [3.44, 0.435], [3.95, 0.505]])
      near(front(8.8 + s*r, 5).z, z)
  }
})

test('Park Avenue: five reliefs narrow at the neck between projecting shafts', () => {
  for (let i = -2; i <= 2; i++) {
    const x = 8.8 + i * 1.43
    near(front(x, 14.83).z, 0.24)
    near(front(x + 0.12, 16.34).z, 0.06)
    assert.ok(front(x + 0.12, 16.46).z > 0.07)
    for (const side of [-1, 1]) assert.ok(front(x + side*0.6, 16.1).z > 0.25)
  }
})

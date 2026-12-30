import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, outwardPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { draw } from '../../../src/houses/manhattan/1061250.js'
import spec from '../../../surveys/1061250.json' with { type: 'json' }

const { position, detail, index } = packHouse(draw, spec)
const points = outwardPoints(position, spec.ring)
const cast = meshProbe(points, index, detail, (p, kind) => ({ h: p.y, z: p.z, kind }))
const roof = (x, d) => cast([x, 40, -d], [0, -1, 0])
const front = (x, h) => cast([x, h, 2], [0, 0, -1])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('1061250: packed survey stays finite and within street mesh budget', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length > 0 && index.length <= 36000)
  assertTriangleAreas(points, index, 1e-9, 'face')
})

test('465 West 142nd: four slopes meet at the short high ridge; the west wall steps inward', () => {
  for (const [x, d, h] of [[11.77, 10, 20.496], [3, 14, 16.115], [19, 12, 16.907],
    [12, 4, 19.273], [12, 24, 18.455], [0.6, 8, 14.916]]) {
    const hit = roof(x, d)
    near(hit.h, h)
    assert.equal(hit.kind, 5)
  }
  assert.equal(roof(0.6, 12), undefined)
  assert.equal(roof(5, 27.42), undefined)
  near(roof(23.8, 24).h, 18.11)
  assert.equal(roof(24.06, 24), undefined)
})

test('465 West 142nd: upper lancets, recessed oculus, central fan and stair treads', () => {
  for (const x of [1.96, 5.44, 8.33, 16.61, 19.44, 21.93]) {
    const light = front(x + 0.18, 10.59)
    near(light.z, -0.18)
    assert.equal(light.kind, 9.375)
    near(front(x + 0.18, 11.45).z, 0)
  }
  near(front(12.28, 7.37).z, -0.52)
  near(front(12.28, 9.12).z, 0)
  near(front(12.62, 11.33).z, -0.25)
  near(front(10.04, 7.43).z, 0)
  near(roof(12, -0.3).h, 18.35)
  near(roof(12, -0.68).h, 2.13)
  for (let i = 1; i < 12; i++) near(roof(12, -0.995 - (i-0.5)*0.284).h, 2.13*(1-i/12))
  assert.equal(roof(12, -4.23), undefined)
})

test('465 West 142nd: seven high lights in the east return beyond the front corner', () => {
  const east = (d, h) => cast([25, h, -d], [-1, 0, 0])
  for (const d of [1.74, 4.24, 6.84, 9.36, 11.75, 14.24, 16.81]) {
    assert.equal(east(d + 0.14, 9.13).kind, 9.375)
    assert.equal(east(d + 0.14, 11.5).kind, 0)
  }
})

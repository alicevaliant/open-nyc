import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, outwardPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { draw } from '../../../src/houses/manhattan/1034215.js'
import spec from '../../../surveys/1034215.json' with { type: 'json' }

const { position, detail, index } = packHouse(draw, spec)
const points = outwardPoints(position, spec.ring)
const cast = meshProbe(points, index, detail, (p, kind) => ({ h: p.y, z: p.z, kind }))
const roof = (x, d) => cast([x, 72, -d], [0, -1, 0])
const front = (x, h) => cast([x, h, 2], [0, 0, -1])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('30 West 44th Street: finite faces inside the individual study budget', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 36000)
  assertTriangleAreas(points, index, 1e-9, 'face')
})

test('West 44th: cornice projects over four separate brick window reveals', () => {
  for (const x of [2.48,6.26,8.84,12.76]) {
    const glass = front(x, 20.32)
    near(glass.z, -0.31)
    near(glass.kind, 9.375)
    near(front(x, 34.98).z, 1.34)
  }
  near(front(7.6, 20.32).z, 0)
  near(front(6.25, 15.5).z, 1.17)
  near(front(2.48, 28.54).z, 0.94)
})

test('West 44th: stepped terraces and localized rear crown', () => {
  for (const [x,d,h] of [[6,1,42.1],[6,3,44.115],[6,7,49.28],[6,11,55.595],
    [8,18,62.92],[3,18,55.595]]) near(roof(x,d).h,h)
  assert.equal(roof(15.5,24), undefined)
})

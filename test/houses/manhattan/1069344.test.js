import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, outwardPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { draw } from '../../../src/houses/manhattan/1069344.js'
import spec from '../../../surveys/1069344.json' with { type: 'json' }

const { position, detail, index } = packHouse(draw, spec)
const points = outwardPoints(position, spec.ring)
const cast = meshProbe(points, index, detail, (p, kind) => ({ h: p.y, z: p.z, kind }))
const roof = (x, d) => cast([x, 80, -d], [0, -1, 0])
const front = (x, h) => cast([x, h, 2], [0, 0, -1])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('1069344: packed survey stays finite and within street mesh budget', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length > 0 && index.length <= 36000)
  assertTriangleAreas(points, index, 1e-9, 'face')
})

test('305 Second: pavilion roof below separate stack; court and central front not filled', () => {
  near(roof(7,6).h,36.16)
  near(roof(7,26).h,37.68)
  near(roof(6,-0.55).h,36.7)
  assert.equal(roof(-5,4),undefined)
  assert.equal(roof(-3,34),undefined)
  assert.ok(points.every(p => p.y < 37.69))
})

test('305 Second: five north pavilion bays with projecting keys and corner return', () => {
  for (const x of [2.6,4.5,6.43,8.4,10.32]) {
    for (const y of [11,15,20,26,31]) assert.equal(front(x,y).kind,9.375)
    near(front(x,29.09).z,0.4)
    near(front(x,19.41).z,0.35)
  }
  near(front(3.5,21.2).z,0.045)
  assert.equal(cast([19,26,-4],[ -1,0,0 ]).kind,9.375)
})

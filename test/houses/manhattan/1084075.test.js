import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, outwardPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { draw } from '../../../src/houses/manhattan/1084075.js'
import spec from '../../../surveys/1084075.json' with { type: 'json' }

const { position, detail, index } = packHouse(draw, spec)
const points = outwardPoints(position, spec.ring)
const cast = meshProbe(points, index, detail, (p, kind) => ({ h: p.y, z: p.z, kind }))
const roof = (x, d) => cast([x, 40, -d], [0, -1, 0])
const front = (x, h) => cast([x, h, 2], [0, 0, -1])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('1084075: packed survey stays finite and within street mesh budget', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length > 0 && index.length <= 36000)
  assertTriangleAreas(points, index, 1e-9, 'face')
})

test('Convent Avenue: step behind the parapet, tall fly tower, diagonal roof and rear stage', () => {
  for (const [x,d,h] of [[3.1,0.22,16.94],[5.2,1.89,15.26],[3,8,17.63],[-7,40,24.89],
    [-18,12,10.31258],[-23,32,13.42],[-15,48,19.65],[2,58,10.12]]) near(roof(x,d).h,h)
  assert.equal(roof(12,52),undefined)
  assert.equal(roof(-32,32),undefined)
})

test('Aaron Davis Hall: projecting inscription, recessed curtain wall and raised court', () => {
  near(front(5.3,14.19).z,0.009)
  for (let i=0;i<9;i++) {
    const x = (i+0.5)*1.16
    const pane = front(x,8.3)
    assert.equal(pane.kind,9.375)
    assert.ok(pane.z < -1.42 && pane.z > -1.89)
  }
  const street = (x,h) => cast([x,h,10],[0,0,-1])
  near(street(-2,2.04).z,6.54)
  near(street(-9,7.72).kind,9.375)
  near(roof(4.11,-6.08).h,0.217)
  near(roof(4.11,-2.01).h,2.604)
})

test('Lobby: three lights clear of the blade and a sloping fascia behind the stepped eaves', () => {
  const street = (x,h) => cast([x,h,10],[0,0,-1])
  for (const x of [-12.85,-12.22,-11.59]) assert.equal(street(x,8).kind,9.375)
  for (const x of [-12.46,-11.83]) assert.equal(street(x,8).kind,0)
  near(street(-9.2,11).z,-1.04)
  near(street(-7,11.41).z,-1.15)
  near(street(-5.9,11.77).z,-1.04)
  for (const [x,h] of [[-4.9,12.45],[-3.15,13.18],[-1.8,13.78]]) near(street(x,h).z,-1.22)
})

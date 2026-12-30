import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, outwardPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { draw } from '../../../src/houses/manhattan/1046973.js'
import spec from '../../../surveys/1046973.json' with { type: 'json' }

const { position, detail, index } = packHouse(draw, spec)
const points = outwardPoints(position, spec.ring)
const cast = meshProbe(points, index, detail, (p, kind) => ({ h: p.y, z: p.z, kind }))
const roof = (x, d) => cast([x, 64, -d], [0, -1, 0])
const front = (x, h) => cast([x, h, 8], [0, 0, -1])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('59 East 89th Street: finite nondegenerate packed faces', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length < 36000)
  assertTriangleAreas(points, index, 1e-9, 'face')
})

test('Saint Thomas More: nave, aisle, western ridge and asymmetric tower', () => {
  for (const [x,d,h] of [[4.27,12,18.04], [2.135,12,15.05], [-6.91,11,11.06],
    [10.66,-2.09,31.455], [8.93,-0.06,36.92], [12.58,-4.41,34.3]]) {
    near(roof(x,d).h, h)
  }
  assert.equal(roof(-6,1.4), undefined)
  assert.ok(roof(10,12).h < 8.3)
})

test('Saint Thomas More: great light, porch, screen, bell chamber and pairs of lancets', () => {
  near(front(4,8.04).z, 0.042)
  near(front(4,3.75).z, 2.66)
  near(front(4,1.38).z, 3.077)
  near(front(11.39,20.26).z, 4.64)
  for (const x of [10.403, 11.107]) {
    const hit = front(x, 9.63)
    assert.equal(hit.kind, 9.375)
    near(hit.z, 4.445)
  }
  near(front(10.75,27.2).z, 4.516)
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, outwardPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { draw } from '../../../src/houses/manhattan/1034797.js'
import spec from '../../../surveys/1034797.json' with { type: 'json' }

const { position, detail, index } = packHouse(draw, spec)
const points = outwardPoints(position, spec.ring)
const cast = meshProbe(points, index, detail, (p, kind) => ({ h: p.y, z: p.z, kind }))
const roof = (x, d) => cast([x, 40, -d], [0, -1, 0])
const front = (x, h) => cast([x, h, 2], [0, 0, -1])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('11 West 54th Street: finite nondegenerate packed faces', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length < 36000)
  assertTriangleAreas(points, index, 1e-9, 'face')
})

test('11 West 54th: low front terrace, lifted middle roof and notched tail', () => {
  for (const [x, d, y] of [[3, 3.2, 21.29], [7, 13, 24.16], [5, 21.9, 20.19], [13, 18.1, 20.19]]) {
    near(roof(x, d).h, y)
    assert.equal(roof(x, d).kind, 5)
  }
  assert.equal(roof(11, 21), undefined)
  assert.equal(roof(6, -2), undefined)
})

test('11 West 54th: five tall lights, keyed heads and projecting central balconies', () => {
  for (const x of [1.64, 4.57, 7.57, 10.52, 13.45]) {
    for (const y of [6.52, 10.4, 14.18]) {
      near(front(x, y).z, -0.215)
      assert.equal(front(x, y).kind, 9.375)
    }
    near(front(x, 15.24).z, 0.18)
  }
  near(front(7.57, 5.71).z, 1.52)
  near(front(7.57, 10.69).z, 1.1)
  near(front(1.64, 5.71).z, 0.676) // centre post stands 30 mm proud
  near(front(1.64, 16.4).z, 0.81)
})

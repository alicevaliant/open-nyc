import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, outwardPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { draw } from '../../../src/houses/manhattan/1051438.js'
import spec from '../../../surveys/1051438.json' with { type: 'json' }

const { position, detail, index } = packHouse(draw, spec)
const points = outwardPoints(position, spec.ring)
const cast = meshProbe(points, index, detail, (p, kind) => ({ h: p.y, z: p.z, kind }))
const roof = (x, d) => cast([x, 64, -d], [0, -1, 0])
const front = (x, h) => cast([x, h, 2], [0, 0, -1])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('7 East 96th Street: finite nondegenerate packed faces', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length < 36000)
  assertTriangleAreas(points, index, 1e-9, 'face')
})

test('Codman: gate, shuttered lights, balcony and three fanlights', () => {
  near(front(1.88, 1.34).z, -0.126)
  for (const x of [2.46, 5.98, 9.65]) {
    near(front(x, 4.71).z, 1.037)
    for (const h of [6.82, 11.62]) {
      const glass = front(x + 0.24, h)
      assert.equal(glass.kind, 9.375)
      near(glass.z, -0.206)
    }
    near(front(x + 0.987, 12.11).z, 0.101)
    near(front(x + 0.21, 17.01).z, 0.028)
  }
})

test('Codman: pitched section and stepped roofs around open court', () => {
  for (const [x,d,h] of [[4,3.37,19.335],[6,7,21.21],[7,14,21.14],
    [10,14,23.73],[4,19,14.22],[3,28,17.59],[7,28,20.44],[10,28,23.01]]) {
    near(roof(x,d).h, h)
  }
  assert.equal(roof(2,18), undefined)
  assert.equal(roof(5,23.4), undefined)
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, outwardPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { draw } from '../../../src/houses/manhattan/1038908.js'
import spec from '../../../surveys/1038908.json' with { type: 'json' }

const { position, detail, index } = packHouse(draw, spec)
const points = outwardPoints(position, spec.ring)
const cast = meshProbe(points, index, detail, (p, kind) => ({ h: p.y, z: p.z, kind }))
const roof = (x, d) => cast([x, 40, -d], [0, -1, 0])
const front = (x, h) => cast([x, h, 2], [0, 0, -1])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('327 East 47th Street: finite nondegenerate packed faces', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length < 36000)
  assertTriangleAreas(points, index, 1e-9, 'face')
})

test('East 47th: measured wings, descending central plane and low rear edge', () => {
  for (const [x, d, h] of [[17, 7, 18.56], [23, 12, 22.31], [5, 19, 14.28], [26, 19, 18.62],
    [15, 16, 11.422], [15, 23, 10.282], [15, 28, 8.55], [3, 28, 7.73]]) {
    near(roof(x, d).h, h)
    assert.equal(roof(x, d).kind, 5)
  }
  assert.equal(roof(10, 31.1), undefined)
  assert.equal(roof(30.1, 26), undefined)
  assert.equal(roof(3, -0.2), undefined)
})

test('East 47th: recessed door, projecting fins, open rafters and rail', () => {
  for (const x of [5.11, 6.22]) {
    near(front(x, 1.48).z, -1.151)
    assert.equal(front(x, 1.48).kind, 9.375)
  }
  near(front(5.54, 1).z, -1.007)
  near(front(10.5, 3).z, -0.024)
  near(front(11.84, 4.39).z, -1.19)
  near(front(11.84, 7.83).z, -0.473)
  near(front(11.77, 7.87).z, -0.484)
  near(front(11.77, 7.95).z, -1.36)
  near(front(11.84, 15.35).z, -0.064)
  near(front(11.84, 16.3).z, -2.34)
  near(roof(10.09, 0.83).h, 18.416)
  near(roof(10.73, 0.83).h, 14.36)
  near(roof(10.73, 1.43).h, 18.56)
})

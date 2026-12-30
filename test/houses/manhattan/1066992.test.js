import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, outwardPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { draw } from '../../../src/houses/manhattan/1066992.js'
import spec from '../../../surveys/1066992.json' with { type: 'json' }

const { position, detail, index } = packHouse(draw, spec)
const points = outwardPoints(position, spec.ring)
const cast = meshProbe(points, index, detail, (p, kind) => ({ h: p.y, z: p.z, kind }))
const roof = (x, d) => cast([x, 80, -d], [0, -1, 0])
const front = (x, h) => cast([x, h, 3], [0, 0, -1])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('59 West 12th Street: sound packed mesh and bounded trim', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 3 * 12000)
  assertTriangleAreas(points, index, 1e-9, 'degenerate face')
})

test('59 West 12th: recessed triples, narrow lights and projecting stone belt', () => {
  for (const x of [8.45, 12.35, 16, 20.58, 25.45, 30.36]) {
    const glass = front(x, 5.8)
    assert.equal(glass.kind, 9.375)
    near(glass.z, -0.18)
  }
  near(front(25.45 + 0.65, 5.8).z, 0.045)
  near(front(25.45, 4.25).z, 0.26)
  near(front(13.1, 5.8).z, 0)
})

test('59 West 12th: low ledge, two street terraces and asymmetric crown', () => {
  near(roof(5, 0.6).h, 27.64)
  near(roof(18, 0.6).h, 33.35)
  near(roof(18, 2.3).h, 39.75)
  near(roof(20, 8).h, 60.8)
  near(roof(26, 8).h, 55.26)
  near(roof(30, 6).h, 46.19)
  assert.equal(roof(3, 12), undefined)
})

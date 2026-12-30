import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, outwardPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { draw } from '../../../src/houses/manhattan/1081059.js'
import spec from '../../../surveys/1081059.json' with { type: 'json' }

const { position, detail, index } = packHouse(draw, spec)
const points = outwardPoints(position, spec.ring)
const cast = meshProbe(points, index, detail, (p, kind) => ({ h: p.y, z: p.z, kind }))
const roof = (x, d) => cast([x, 60, -d], [0, -1, 0])
const front = (x, h) => cast([x, h, 5], [0, 0, -1])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('59 West 44th Street: finite nondegenerate packed faces', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 36000)
  assertTriangleAreas(points, index, 1e-9, 'face')
})

test('59 West 44th: parapet, lower deck, raised rectangle and skew west edge', () => {
  for (const [x, d, h] of [[6, 0.15, 44], [8, 1.84, 42.67], [8, 4, 46.35], [18, 4.2, 42.67]]) {
    near(roof(x, d).h, h)
  }
  assert.equal(roof(2.5, 9.1), undefined)
  near(roof(20.53, 9.1).h, 42.67)
})

test('59 West 44th: paired folded stacks stand forward of three inset center lights', () => {
  for (const y of [11, 13.86, 17.3, 21, 24.4, 27.8, 30.73, 34.22, 37.9]) {
    for (const x of [2.14, 5.95, 16.02, 19.75]) {
      near(front(x, y).z, 0.71)
      assert.equal(front(x, y).kind, 9.375)
      assert.ok(front(x - 0.84, y).z < 0.56 && front(x - 0.84, y).z > 0.37)
    }
    for (const x of [9.55, 11.22, 12.89]) {
      near(front(x, y).z, -0.23)
      assert.equal(front(x, y).kind, 9.375)
    }
  }
  near(front(3.45, 37.3).z, 0.92)
  near(front(4.11, 8.74).z, 0.55)
  near(front(11.22, 10).z, 0.28)
})

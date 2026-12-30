import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, outwardPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { draw } from '../../../src/houses/manhattan/1034207.js'
import spec from '../../../surveys/1034207.json' with { type: 'json' }

const { position, detail, index } = packHouse(draw, spec)
const points = outwardPoints(position, spec.ring)
const cast = meshProbe(points, index, detail, (p, kind) => ({ h: p.y, z: p.z, kind }))
const roof = (x, d) => cast([x, 60, -d], [0, -1, 0])
const front = (x, h) => cast([x, h, 5], [0, 0, -1])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('15 West 43rd Street: finite nondegenerate packed faces', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 36000)
  assertTriangleAreas(points, index, 1e-9, 'face')
})

test('15 West 43rd: two shoulder decks, center contact, no second tower or west wing', () => {
  near(roof(1.5, 1.5).h, 33.31)
  near(roof(20, 0.15).h, 34)
  near(roof(20, 1.5).h, 33.31)
  near(roof(8, 1.5).h, 35.78)
  near(roof(14, 14).h, 35.78)
  assert.equal(roof(-1, 8), undefined)
  assert.equal(roof(22.85, 29), undefined)
  assert.equal(roof(6, 30.4), undefined)
  near(roof(20, 30.4).h, 35.78)
  near(roof(12, -3.4).h, 3.47)
  assert.equal(roof(8.5, -2), undefined)
  assert.equal(roof(14, -4), undefined)
})

test('15 West 43rd: eight ranks, broader third row and three tilted leaves', () => {
  for (const x of [2.723, 6.301, 9.879, 13.457, 17.035, 20.613]) {
    for (const y of [5.3, 10, 14.4, 21.51, 24.756, 28.05, 31.21]) {
      const p = front(x, y)
      assert.equal(p.kind, 9.375, `${x} ${y}`)
      near(p.z, y < 16 ? -0.24 : -0.18)
    }
    assert.equal(front(x + 1.27, 14.4).kind, 9.375)
    near(front(x + 1.27, 10).z, 0)
    near(front(x, 18.8).z, x < 10 ? -0.07 : -0.18)
  }
  near(front(9.879, 22.87).z, -0.158)
  near(front(2.863, 18.8).z, 0.245)
  near(front(2.583, 18.8).z, -0.385)
  near(front(2.313, 18.8).z, -0.82)
})

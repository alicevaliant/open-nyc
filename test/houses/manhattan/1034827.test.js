import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, outwardPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { draw } from '../../../src/houses/manhattan/1034827.js'
import spec from '../../../surveys/1034827.json' with { type: 'json' }

const { position, detail, index } = packHouse(draw, spec)
const points = outwardPoints(position, spec.ring)
const cast = meshProbe(points, index, detail, (p, kind) => ({ h: p.y, z: p.z, kind }))
const roof = (x, d) => cast([x, 40, -d], [0, -1, 0])
const front = (x, h) => cast([x, h, 2], [0, 0, -1])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('Fifth Avenue Presbyterian nave: finite nondegenerate packed faces', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length < 36000)
  assertTriangleAreas(points, index, 1e-9, 'face')
})

test('nave ridge moves slightly south; the two tower footprints stay open', () => {
  for (const [x, d] of [[1, 2], [6.64759, 5], [15, 5], [20, 21], [-5, 22], [5, 45]]) {
    const offset = x - 6.694 + 0.009282 * d
    near(roof(x, d).h, 30.543 + Math.min(1.0269 * offset, -1.00854 * offset))
    assert.equal(roof(x, d).kind, 5)
  }
  for (const [x, d] of [[-4, 6], [19, 4], [0, 46], [22.5, 23]]) {
    assert.equal(roof(x, d), undefined)
  }
})

test('Fifth Avenue lancets, smaller gable window, deep porch and street stair', () => {
  for (let i = 0; i < 6; i++) {
    const hit = front(3.669 + i * 1.21, 12.22)
    near(hit.z, -0.39)
    assert.equal(hit.kind, 9.375)
    near(roof(7, -1 - 0.295 * i).h, 1.02 - 0.17 * i)
  }
  near(front(6.694, 27.88).z, -0.26)
  near(front(6.694, 28.94).z, 0)
  near(front(6.694, 8.1).z, -1.32)
  near(front(6.694, 8.71).z, 0.56)
  near(front(6.694, 10.8).z, -0.11)
  near(front(6.694, 20.79).z, -0.39)
})

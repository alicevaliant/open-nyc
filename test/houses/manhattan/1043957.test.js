import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, outwardPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { draw } from '../../../src/houses/manhattan/1043957.js'
import spec from '../../../surveys/1043957.json' with { type: 'json' }

const { position, detail, index } = packHouse(draw, spec)
const points = outwardPoints(position, spec.ring)
const cast = meshProbe(points, index, detail, (p, kind) => ({ h: p.y, z: p.z, kind }))
const roof = (x, d) => cast([x, 40, -d], [0, -1, 0])
const front = (x, h) => cast([x, h, 6], [0, 0, -1])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('251 East 71st Street: finite nondegenerate packed faces', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length < 36000)
  assertTriangleAreas(points, index, 1e-9, 'face')
})

test('251 East 71st: oval crowns stand proud of both rims and gated entry', () => {
  for (const x of [1.055, 3.035, 5.035]) {
    for (const y of [4.165, 7.95]) {
      near(front(x, y).z, 0.274)
      near(front(x + 0.51 * 0.74, y).z, 0.17)
      assert.equal(front(x, y).kind, 9.375)
    }
  }
  near(front(4.25, 1.12).z, 2.42)
  near(front(5.035, 2.47).z, 0.165)
})

test('251 East 71st: high lip, falling roof, no second roof over rear part', () => {
  near(roof(3, 0.2).h, 14.72)
  for (const d of [3, 9, 17]) near(roof(3, d).h, 13.487 - 0.04413 * d)
  assert.equal(roof(3, 20), undefined)
})

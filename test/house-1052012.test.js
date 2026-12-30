import test from 'node:test'
import assert from 'node:assert/strict'
import { packMatchedRing, rotatedPoints, assertTriangleAreas, meshProbe } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1052012.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const { position, index, detail } = packMatchedRing(match, feature, 1052012)
const points = rotatedPoints(position, spec.ring)

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 110, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('1052012 production match has a bounded, nondegenerate mesh', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-9)
})

test('St Cecilia: seven lights behind the tripartite vaulted porch and a glazed oculus', () => {
  for (let i = -3; i <= 3; i++) {
    const hit = front(5.67 + i * 1.55, 8.7)
    assert.ok(hit.kind > 9.125)
    near(hit.z, -2.92)
  }
  for (const x of [1.89, 5.67, 9.45]) {
    assert.ok(front(x, 3.65).z < -2.5)
    assert.ok(front(x, 6.26).z >= -0.002)
  }
  assert.ok(front(5.69, 19.89).kind > 9.125)
  near(top(5.72, -1.03).y, 1.04 * 4 / 6)
})

test('East 106th: both tower hips, nave ridge, rear fall and lower annex', () => {
  near(top(2, 15).y, 20.107 + 2 * (25.91 - 20.107) / 5.73)
  near(top(5.73, 13).y, 25.91)
  near(top(5.73, 29.25).y, 23.03)
  near(top(27, 28).y, 8.158 + 0.048 * 27)
  for (const x of [-3.02, 14.48]) near(top(x, 4.9).y, 18.07 + 0.68 * 1.45)
  assert.equal(top(26, 19), undefined)
})

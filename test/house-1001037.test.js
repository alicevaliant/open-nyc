import test from 'node:test'
import assert from 'node:assert/strict'
import { packMatchedRing, rotatedPoints, assertTriangleAreas, meshProbe } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1001037.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const { position, index, detail } = packMatchedRing(match, feature, 1001037)
const points = rotatedPoints(position, spec.ring)

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 70, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('1001037 production match has a bounded, nondegenerate mesh', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-9)
})

test('1001037 projected opening controls survive mesh packing', () => {
  const { matrix, controls } = spec.fit
  for (const [x, y, u, v] of controls) {
    const point = points.find(p => Math.hypot(p.x - x, p.y - y) < 0.001 && p.z > -0.5)
    assert.ok(point, `missing ${x}, ${y}`)
    const [r, s, w] = matrix.map(([a, b, c]) => a * point.x + b * point.y + c)
    assert.ok(Math.hypot(r / w - u, s / w - v) < 6)
  }
})

test('Trinity Place: clerestory, stone piers and the two angled leaves', () => {
  near(front(15.8, 1).z, 0.24)
  near(front(17, 3.1).z, -0.042)
  near(front(19.43, 1.6).z, -0.026)
  near(front(21.79, 2.4).z, 0.077)
  assert.ok(front(18.8, 1.2).z < -0.4)
  assert.ok(front(20.64, 1.2).z < -0.4)
  near(front(22.63, 1.6).z, 0.051)
})

test('Only the base; no duplicate setbacks or replacement for the service wing', () => {
  near(top(12, 3).y, 38.08)
  near(top(12, 15).y, 39.69)
  assert.ok(points.every(p => p.y < 39.7))
  for (const id of [3726707482, 3726707460, 3726707492]) {
    const part = [...features(tile.building)].find(f => f.id === id)
    for (const ring of part.loadGeometry()) assert.equal(match(part, [ring], spec.bin), undefined)
  }
})

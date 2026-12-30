import test from 'node:test'
import assert from 'node:assert/strict'
import { packMatchedRing, rotatedPoints, assertTriangleAreas, meshProbe } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1006836.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const { position, index, detail } = packMatchedRing(match, feature, 1006836)
const points = rotatedPoints(position, spec.ring)

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 70, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('1006836 production match has a bounded, nondegenerate mesh', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-9)
})

test('1006836 projected opening controls survive mesh packing', () => {
  const { matrix, controls } = spec.fit
  for (const [x, y, u, v] of controls) {
    const point = points.find(p => Math.hypot(p.x - x, p.y - y) < 0.001 && p.z > -0.5)
    assert.ok(point, `missing ${x}, ${y}`)
    const [r, s, w] = matrix.map(([a, b, c]) => a * point.x + b * point.y + c)
    assert.ok(Math.hypot(r / w - u, s / w - v) < 6)
  }
})

test('Second Avenue: stepped front and sloping hall edges survive packing', () => {
  near(top(6, 4).y, 11.32)
  near(top(29, 2).y, 11.6)
  near(top(6, 17).y, 23.94)
  near(top(22, 20).y, 16.69)
  assert.ok(top(22, 11).y < 15 && top(22, 31).y < 15)
  near(top(28, 30).y, 19.52)
  near(front(22.5, 4, 8).z, 5.28)
  near(front(22.5, 10).z, 0.135)
  assert.equal(front(15.12, 8.6).kind, 9.375)
})

test('Second Avenue: only the duplicate in the 64-unit margin is suppressed', () => {
  const other = decode(gunzipSync(readFileSync(new URL('../public/harbor/14-4824-6159.gz', import.meta.url))))
  const f = [...features(other.building)].find(f => f.id === 33403970)
  const select = studiesFor('4824,6159')
  const clipped = f.loadGeometry().filter(r => select(f, [r], spec.bin))
  assert.equal(clipped.length, 1)
  assert.ok(clipped[0].every(p => p.y >= -64 && p.y < 0))
  assert.equal(f.properties.render_height, feature.properties.render_height)
  const duplicate = new Batch()
  select(f, clipped, spec.bin)(duplicate)
  assert.equal(duplicate.indices.length, 0)
  assert.equal(select(f, clipped, 0), undefined)
})

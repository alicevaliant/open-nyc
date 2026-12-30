import test from 'node:test'
import assert from 'node:assert/strict'
import { packMatchedRing, rotatedPoints, assertTriangleAreas, meshProbe } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1020079.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const { position, index, detail } = packMatchedRing(match, feature, 1020079)
const points = rotatedPoints(position, spec.ring)

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 85, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('1020079: packed study keeps a bounded street projection and valid triangles', () => {
  assert.ok(index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (const p of points) assert.ok(p.z < 1.11 && p.y > -0.69)
  assertTriangleAreas(points, index, 1e-9)
})

test('207 East 32nd: door right, continuous balconies, paired crowns and glazed openings', () => {
  near(front(4.9, 2.7).z, -0.219)
  near(front(1.42, 2.7).z, -0.18)
  for (const x of [2.14, 5.16]) {
    for (const y of [7.3, 11.1, 15.1]) assert.ok(front(x + 0.22, y).kind > 9.125)
    assert.ok(front(x, 9).z > 0.27)
    assert.ok(front(x, 17.34).z > 0.2)
  }
  near(front(3.4, 5.22).z, 1.1)
  near(front(3.4, 13.5).z, 0.84)
  assert.ok(front(3.4, 11).z < 0.02)
})

test('207 East 32nd: shallow valley, rising rear roof and retained footprint notch', () => {
  near(top(3, 2).y, 17.086)
  near(top(3, 9.444).y, 16.826)
  near(top(3, 24).y, 17.313)
  near(top(0.2, 2).y, 19.5)
  assert.ok(top(1, 29))
  assert.equal(top(5, 29), undefined)
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { packMatchedRing, rotatedPoints, assertTriangleAreas, meshProbe } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1024982.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const { position, index, detail } = packMatchedRing(match, feature, 1024982)
const points = rotatedPoints(position, spec.ring)

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 80, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('1024982 has a bounded mesh without collapsed triangles', () => {
  assert.ok(index.length < 36000)
  for (const p of points) assert.ok(p.z < 0.21 && p.y >= -1.32 && p.y <= 57.68)
  assertTriangleAreas(points, index, 1e-9)
})

test('Ninth Avenue keeps four-light recesses, separated top triplets and the lower roof', () => {
  for (let i = 0; i < 9; i++) {
    const x = 7.1 + 5.6 * i
    near(front(x - 0.46, 15).z, -0.18)
    near(front(x, 15).z, -0.114)
    near(front(x, 39.6).z, -0.18)
    near(front(x + 0.79, 39.6).z, 0.15)
    near(front(x + 1.57, 39.6).z, -0.18)
  }
  near(front(9, 5.2).z, 0.19)
  near(top(45, 12).y, 47)
  near(top(46, 24).y, 50.3)
  near(top(26, 0.14).y, 48.6)
})

test('44th Street shares the course heights and reads as three grouped fields', () => {
  for (const d of [8.91, 14.0, 19.09]) {
    const hit = probe([64, 19.8, -d - 0.5], [-1, 0, 0])
    assert.equal(hit.kind, 9.375)
  }
  const support = front(29, 56)
  assert.ok(support.z < -10 && support.z > -11)
})

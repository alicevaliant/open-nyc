import test from 'node:test'
import assert from 'node:assert/strict'
import { packMatchedRing, rotatedPoints, assertTriangleAreas, meshProbe } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1017097.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const { position, index, detail } = packMatchedRing(match, feature, 1017097)
const points = rotatedPoints(position, spec.ring)

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 200, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('1017097 exact production ring: packed triangle budget and valid geometry', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-9)
})

test('Fifth Avenue: lower and upper arcades recess behind stone and projecting order', () => {
  near(front(29.9, 3.55).z, 1.58)
  near(front(29.9, 10.48).z, -0.48)
  near(front(29.9, 41.07).z, -0.29)
  near(front(29.9, 13).z, 2.31)
  near(front(53.8, 13).z, 1.06)
  near(front(54.48, 30.78).kind, 9.375)
})

test('Main roof stays below the south step and street parapet', () => {
  near(top(20, 4).y, 44.375)
  near(top(55, 8).y, 46.435)
  near(top(20, 0.04).y, 45.9)
})

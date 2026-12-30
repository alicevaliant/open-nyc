import test from 'node:test'
import assert from 'node:assert/strict'
import { packMatchedRing, rotatedPoints, assertTriangleAreas, meshProbe } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1035404.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const { position, index, detail } = packMatchedRing(match, feature, 1035404)
const points = rotatedPoints(position, spec.ring)

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 180, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('1035404 exact production ring: packed triangle budget and valid geometry', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-9)
})

test('383 Madison: roof stops at the podium, not the upper octagon', () => {
  near(top(21, 21).y, 46.2)
  near(top(3, 1).y, 46.2)
  near(top(1.1, -0.08).y, 47.05)
  assert.ok(points.every(p => p.y < 47.06))
})

test('Madison: glass corner, single then paired lights and stepped piers on five rows', () => {
  near(front(4.1, 24).z, 0.307) // stone joint
  for (const h of [18, 24.4, 30, 35, 42]) {
    for (const x of [0.8, 3, 5.55, 6.85]) near(front(x, h).kind, 9.375)
    near(front(4.1, h).z, 0.29)
    near(front(6.2, h).z, 0.19)
    near(probe([-3, h, -1], [1, 0, 0]).kind, 9.375)
  }
  assert.notEqual(front(4.1, 2).kind, 9.375)
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { packMatchedRing, rotatedPoints, assertTriangleAreas, meshProbe } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1022665.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const { position, index, detail } = packMatchedRing(match, feature, 1022665)
const points = rotatedPoints(position, spec.ring)

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 180, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('1022665 exact production ring: packed triangle budget and valid geometry', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-9)
})

test('W 46th: two shoulder decks, ridge, apse and spire', () => {
  for (const [x, d, h] of [[4, 6, 17.35], [34, 6, 17.41], [4, 22, 21.19], [34, 14, 20.68],
    [20.95, 15, 34.83], [21, 39.65, 44.63], [9, 49, 15.06]]) near(top(x, d).y, h)
  assert.ok(top(21, 50).y > 27 && top(21, 50).y < 31)
})

test('W 46th: recessed rose and gable lights, split portal and stairs', () => {
  near(front(20.8, 19.5).kind, 9.375)
  near(front(20.9, 29.38).kind, 9.375)
  assert.ok(front(20.95, 2.5).z > front(22, 2.5).z)
  near(top(21.5, -1.33).y, 0.16)
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { packMatchedRing, rotatedPoints, assertTriangleAreas, meshProbe } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1057312.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const { position, index, detail } = packMatchedRing(match, feature, 1057312)
const points = rotatedPoints(position, spec.ring)

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 90, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('1057312 exact production ring: packed triangle budget and valid geometry', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-9)
})

test('370 Riverside: recessed pairs framed by the bright crown and central ledge', () => {
  for (const x of [2.65, 6.5, 10.35]) {
    for (const y of [22.3, 32, 35.4, 38.5, 41.8, 45]) {
      const pane = front(x + 0.45, y)
      near(pane.kind, 9.375)
      near(pane.z, -0.175)
      near(front(x, y).z, -0.14)
    }
    near(front(x, 43).z, 0.107)
  }
  near(front(2.65, 29.6).z, 0)
  near(front(6.5, 29.6).z, 0.47)
  near(front(4, 40).z, 0.34)
  near(front(4, 46.8).z, 0.49)
})

test('370 Riverside: stepped roof, raised clusters and court cutout', () => {
  near(top(4, 5).y, 46.07)
  near(top(10, 10).y, 49.08)
  near(top(9, 5).y, 52.41)
  near(top(-5, 26).y, 56.95)
  assert.equal(top(1, 16), undefined)
})

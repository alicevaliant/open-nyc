import test from 'node:test'
import assert from 'node:assert/strict'
import { packMatchedRing, rotatedPoints, assertTriangleAreas, meshProbe } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1079146.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const { position, index, detail } = packMatchedRing(match, feature, 1079146)
const points = rotatedPoints(position, spec.ring)

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 40, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('1079146 exact production ring: packed triangle budget and valid geometry', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-9)
})

test('Chambers Street: projected portico above two stair flights, linked three-bay ends', () => {
  near(top(8.5, -2.6).y, 2.625)
  near(top(8.5, -4.49).y, 1.75)
  assert.equal(top(8.5, -8.1), undefined)
  near(top(8.5, 9).y, 17.68)
  near(front(8.5, 7).z, -4.95)
  near(front(8.75, 10.65).z, -4.56)
  near(front(6.28, 4).z, 0.09)
  near(front(8.75, 17.4).z, 0.54)
  for (const x of [1.52, 6.28, 11.16, 15.92]) assert.ok(front(x, 10).z > -0.25)
  for (const x of [-26.2, -20.6, -14.6, 32.4, 38.15, 44]) {
    assert.ok(front(x, 8.13).kind > 9)
    assert.ok(front(x, 14.12).kind > 9)
  }
})

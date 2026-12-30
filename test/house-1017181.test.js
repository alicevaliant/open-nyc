import test from 'node:test'
import assert from 'node:assert/strict'
import { packMatchedRing, rotatedPoints, assertTriangleAreas, meshProbe } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1017181.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const { position, index, detail } = packMatchedRing(match, feature, 1017181)
const points = rotatedPoints(position, spec.ring)

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 40, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('1017181 exact production ring: packed triangle budget and valid geometry', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-9)
})

test('36th Street: portico is open into the shadow of the arch, not painted on the wall', () => {
  near(front(17.38, 2.1).z, -3.55)
  near(front(17.85, 8.9).z, -3.86)
  assert.ok(front(15.09, 3.8).z > 0.2)
  near(front(9.99, 4).z, 0.15)
  near(front(24.77, 4).z, 0.15)
  near(top(17.38, 1.6).y, 10.92)
  near(top(17.38, 0.05).y, 12.9)
  near(top(-5, 13).y, 8.37)
  near(top(-25, 5).y, 12)
  near(top(17.38, -2.25).y, 1.32 * 4 / 9)
  assert.equal(top(17.38, -4), undefined)
})

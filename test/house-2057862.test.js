import test from 'node:test'
import assert from 'node:assert/strict'
import { packMatchedRing, rotatedPoints, assertTriangleAreas, meshProbe } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/2057862.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const { position, index, detail } = packMatchedRing(match, feature, 2057862)
const points = rotatedPoints(position, spec.ring)

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 40, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.004, `${a} vs ${b}`)

test('2057862: packed geometry is finite and nondegenerate', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 36000)
  assertTriangleAreas(points, index, 1e-9)
})

test('Lisanti Chapel: the gated door stands between two barred lancets', () => {
  for (const x of [0.865,3.865]) {
    near(front(x,2.2).z,0.116)
    near(front(x+0.04,2.2).z,0.021)
    near(front(x,1.65).z,0.196)
  }
  near(front(2.36,1.02).z,0.116)
  near(front(2.58,1.02).z,0.059)
  near(front(2.36,4.65).z,0.123)
  near(top(2.56,-0.61).y,0.16)
  near(top(2.56,-0.38).y,0.32)
  assert.equal(top(2.56,-0.8),undefined)
})

test('Lisanti Chapel: open bellcote rises above a tapered pitched roof', () => {
  near(top(2.36,0.106).y,7.96)
  near(front(2.36,6.028).z,0.049)
  near(front(2.725,6.45).z,0.05)
  assert.equal(front(2.15,6.43),undefined)
  near(top(2.53,4.515).y,6.195)
  assert.ok(top(0.53,3).y<4.7)
  assert.ok(top(4.21,3).y<4.95)
  assert.equal(top(0.125,6.35),undefined)
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { packMatchedRing, rotatedPoints, meshProbe } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1010379.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature && f.loadGeometry().some(r => match(f,[r],spec.bin)))
const { position, index, detail } = packMatchedRing(match, feature, 1010379)
const points = rotatedPoints(position, spec.ring)

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 100, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('Greenwich Street: narrower end bay, recessed lights and eight ribbons below the retained setback', () => {
  assert.ok(index.length < 36000)
  for (const x of [7.05, 17.6, 28.5, 39.5]) near(front(x, 9.07).z, 0)
  for (const x of [2.4, 10, 21, 33.5, 42.1]) near(front(x, 9.07).kind, 9.375)
  for (const y of [13, 17, 21, 25, 28, 32, 36, 40]) {
    near(front(3, y).kind, 9.375)
    near(front(3, y).z, -0.1)
  }
  near(top(19, 2).y, 41.95)
  assert.ok(Math.max(...points.map(p => p.y)) < 45)
  const upper = [...features(tile.building)].find(f => f.id === 2139099202)
  assert.equal(match(upper, upper.loadGeometry(), spec.bin), undefined)
})

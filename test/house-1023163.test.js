import test from 'node:test'
import assert from 'node:assert/strict'
import { packMatchedRing, rotatedPoints, meshProbe } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1023163.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const { position, index, detail } = packMatchedRing(match, feature, 1023163)
const points = rotatedPoints(position, spec.ring)

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 40, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('125 West 53rd: recessed Sixth Avenue base, glass grids alternating with stone and projecting lamps', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length < 36000)
  near(front(18, 1.7).z, -1.18)
  near(front(18, 4.8).z, 0.14)
  for (const x of [18, 42]) {
    for (let i = 0; i < 8; i++) {
      const y = 5.84 + i * (18.67 - 5.84) / 8
      if (i) near(front(x, y).z, 0.085)
      assert.equal(front(x, y + 0.7).kind, 9.375)
    }
  }
  near(front(31, 12.2).z, 0.025)
  for (const y of [4.8, 19]) assert.ok(front(24.47, y).z > 0.6)
})

test('podium remains beneath the separate tower and keeps the measured stepped roof groups', () => {
  near(top(56, 95).y, 20.15)
  near(top(42, 66).y, 20.7)
  near(top(11, 16).y, 26)
  near(top(5, 101).y, 23.36)
  near(top(51, 58).y, 27.46)
  near(top(55, 58).y, 29.46)
  assert.ok(points.every(p => p.y < 30))
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { packMatchedRing, rotatedPoints, meshProbe } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/3319505.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const { position, index, detail } = packMatchedRing(match, feature, 3319505)
const points = rotatedPoints(position, spec.ring)

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 180, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('4 MetroTech Center: the podium stops before the separate tower', () => {
  const tower = [...features(tile.building)].find(f => f.id === 7002418992)
  assert.equal(match(tower, tower.loadGeometry(), spec.bin), undefined)
  assert.ok(index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  near(top(22, 2).y, 26.34)
  near(top(22, 5.6).y, 35.13)
  near(top(22, 10).y, 39.85)
  near(top(22, 37).y, 39.85)
})

test('South face: eighteen lights, projecting masonry between and larger ground bays', () => {
  const pitch = 60.70847 / 20
  for (let i = 0; i < 18; i++) {
    for (const y of [11.65, 16.2, 20.75]) {
      assert.equal(front((1.5 + i) * pitch, y).kind, 9.375)
      if (i > 0) near(front((1 + i) * pitch, y).z, 0.24)
    }
  }
  assert.equal(front(6.6, 4).kind, 9.375)
  assert.equal(front(12, 4).kind, 0)
})

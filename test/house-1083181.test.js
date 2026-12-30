import test from 'node:test'
import assert from 'node:assert/strict'
import { rotatedPoints, meshProbe } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1083181.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature &&
  f.loadGeometry().some(r => match(f, [r], spec.bin)))
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1083181))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, spec.bin)(m)
const { position, index, detail } = m.pack()
const points = rotatedPoints(position, spec.ring)

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 115, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)


test('East 42nd: glazed screen behind a splayed entrance, paired roses and a separate portal', () => {
  assert.ok(index.length < 36000)
  assert.ok(position.every(Number.isFinite))
  const screen = front(13.05, 6.1)
  near(screen.z, -3.35)
  near(screen.kind, 9.375)
  near(front(7.34, 5).z, -0.28667)
  for (const x of [4.84, 21.2]) near(front(x + 1.24, 16.85).z, 0.19818)
  near(front(28.65, 3.15).z, 0.13)
  near(front(2.94, 21.4).z, 0.06)
  near(front(1.42, 21.4).z, 0)
})

test('East 42nd: low main deck, narrow raised strip and open notch', () => {
  near(top(10, 11).y, 72.77)
  near(top(21, 42).y, 72.77)
  near(top(27, 22).y, 79.33)
  assert.equal(top(10, 34), undefined)
})

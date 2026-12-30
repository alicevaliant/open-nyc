import test from 'node:test'
import assert from 'node:assert/strict'
import { packMatchedRing, rotatedPoints, meshProbe } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1017084.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const { position, index, detail } = packMatchedRing(match, feature, 1017084)
const points = rotatedPoints(position, spec.ring)

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 40, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('4 Park Avenue: only one packed podium, upper parts left in place', () => {
  assert.ok(index.length > 0 && index.length < 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(points.every(p => p.y < 15.69))
  near(top(18, 8).y, 12.56)
  near(top(41, 5).y, 12.56)
  for (const x of [6, 29, 51]) near(top(x, 7).y, 15.68)
  for (const key of ['4824,6158', '4825,6158', '4824,6157', '4825,6157']) {
    const url = new URL(`../public/harbor/14-${key.replace(',', '-')}.gz`, import.meta.url)
    const map = decode(gunzipSync(readFileSync(url)))
    const select = studiesFor(key)
    const part = [...features(map.building)].find(f => f.id === 2652748622)
    const batch = new Batch()
    select(part, part.loadGeometry(), 1017084)(batch)
    assert.equal(batch.indices.length, key === '4824,6158' ? index.length : 0)
    const upper = [...features(map.building)].find(f => f.id === 2872409332)
    assert.equal(select(upper, upper.loadGeometry(), 1017084), undefined)
  }
})

test('Park Avenue glass behind stone piers, two courses of individually framed lights and projecting drip', () => {
  for (const x of [28.99, 33.39, 42.55, 47.43]) near(front(x, 7.4).z, -0.21)
  for (const x of [26.78, 35.58, 40.22, 49.96]) near(front(x, 7.4).z, 0.07)
  near(front(34, 7.4).z, -0.08)
  near(front(34, 10).z, 0.43)
  for (const x of [25.43, 29.17, 32.95, 48.25, 52.2, 56.1]) {
    for (const y of [11, 14]) {
      near(front(x + 0.4, y).z, -0.13)
      near(front(x + 0.89, y).z, 0.15)
    }
  }
})

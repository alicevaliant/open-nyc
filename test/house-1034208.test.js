import test from 'node:test'
import assert from 'node:assert/strict'
import { packMatchedRing, rotatedPoints, meshProbe } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1034208.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const { position, index, detail } = packMatchedRing(match, feature, 1034208)
const points = rotatedPoints(position, spec.ring)

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 40, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('7 West 43rd Street: a deep portal, cross windows, balcony and a setback', () => {
  assert.ok(index.length / 3 < 12000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (const x of [3.9, 7.7, 22.68, 26.48]) {
    for (const y of [5, 11]) near(front(x + 0.4, y).kind, 9.375)
    near(front(x, 5).z, 0.13)
    near(front(x, 14.55).z, 0.08)
  }
  near(front(15.2, 2).z, -1.87)
  near(front(15.2, 8.8).z, 1.39)
  near(front(15.2, 17.8).z, 1.12)
  near(top(15, 3).y, 18.67)
  near(top(15, 6).y, 14.68)
  near(top(15, 19).y, 14.68)
})

test('7 West 43rd: neighboring wing and upper parts do not receive the drawing', () => {
  const retained = [3904039042, 3904039022, 3904039030]
  for (const id of retained) {
    const f = [...features(tile.building)].find(f => f.id === id)
    assert.ok(f)
    for (const ring of f.loadGeometry()) assert.equal(match(f, [ring], spec.bin), undefined)
  }
})

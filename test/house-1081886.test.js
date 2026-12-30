import test from 'node:test'
import assert from 'node:assert/strict'
import { packMatchedRing, rotatedPoints, meshProbe } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1081886.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const { position, index, detail } = packMatchedRing(match, feature, 1081886)
const points = rotatedPoints(position, spec.ring)

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 65, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('95 Bennett: only the corner ring dispatches; fitted roof and rear rise', () => {
  assert.ok(index.length / 3 < 12000)
  near(top(3, 12).y, 11.71)
  near(top(8, 25).y, 14.54)
  near(top(3, 0.09).y, 12.56)
  near(front(3, 9).z, 0.125)
  const stair = front(8, 7)
  assert.equal(stair.kind, 9.375)
  near(stair.z, 0.848)
  near(front(8, 0.1, 5).z, 3.44)
  near(front(8, 0.26, 5).z, 3.14)
})

test('W 186th: split curtain above the recessed lower wall and posts', () => {
  const side = (d, y) => probe([-3, y, -d], [1, 0, 0])
  assert.equal(side(4.2, 7.3).kind, 9.375)
  assert.equal(side(4.2, 10.4).kind, 9.375)
  near(side(4.2, 2).x, 3.85)
  near(side(7.32, 2).x, 0.07)
})

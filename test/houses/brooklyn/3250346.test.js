import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseTile, packMatchedRing, rotatedPoints, meshProbe } from '../../../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Batch, decode, features } from '../../../src/tiles.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/3250346.json' with { type: 'json' }

const tile = loadHouseTile(spec.tile.join('-'))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature && f.loadGeometry().some(r => match(f,[r],spec.bin)))
const { position, index, detail } = packMatchedRing(match, feature, 3250346)
const points = rotatedPoints(position, spec.ring)

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 100, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('Jay Street: three doors, central arch, belfry and lower unequal wings', () => {
  assert.ok(index.length < 36000)
  for (const x of [2.8, 7.85, 12.6]) near(front(x + 0.45, 1.88).z, 0.465)
  near(front(7.63, 10.15).kind, 9.375)
  near(front(2.74, 9.8).z, 0.34)
  near(front(7.79, 18.19).kind, 9.375)
  near(top(7.79, 2.68).y, 30.95)
  near(top(-2, 43).y, 8)
  near(top(19, 43).y, 4.7)
})

test('paired Jay Street shafts stand clear of the stepped arch and carry a common hood', () => {
  for (const axis of [5.45, 9.81]) {
    near(front(axis, 5.52).z, 0.62)
    near(front(axis, 7).z, 0)
    for (const shaft of [axis - 0.36, axis + 0.36]) {
      near(front(shaft, 7).z, 0.52)
      near(front(shaft, 11).z, 0.63)
    }
    near(front(axis, 12.2).z, 1.05)
  }
  near(front(6.3, 8.98).z, 0.46)
  near(front(7.63, 10.32).z, 0.52)
  near(front(7.63, 8.73).z, 0.11)
  near(front(7.63, 8.88).kind, 9.375)
  for (const x of [2.74, 12.49]) near(front(x, 10.25).z, 0.56)
})

test('the northern buffer has only the matching Jay Street copy suppressed', () => {
  const bytes = readFileSync(new URL('../../../public/harbor/14-4824-6160.gz', import.meta.url))
  const clip = studiesFor('4824,6160')
  const fs = [...features(decode(gunzipSync(bytes)).building)].filter(f => f.id === 2418237040)
  const draws = fs.flatMap(f => f.loadGeometry().map(r => clip(f, [r], spec.bin))).filter(Boolean)
  assert.equal(draws.length, 1)
  const batch = new Batch()
  draws[0](batch)
  assert.equal(batch.pack().index.length, 0)
})

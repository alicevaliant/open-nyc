import test from 'node:test'
import assert from 'node:assert/strict'
import { rotatedPoints, assertTriangleAreas, meshProbe } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1036205.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1036205))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1036205)(m)
const { position, index, detail } = m.pack()
const points = rotatedPoints(position, spec.ring)

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 65, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)


test('Park podium replaces only the nominated ring and stays under the 30.3 m coping', () => {
  assert.ok(index.length <= 36000)
  for (const p of points) assert.ok(p.y <= 30.3 && p.z < 0.47)
  assertTriangleAreas(points, index, 1e-9)
  for (const part of [1449322922, 1449322942]) {
    const other = [...features(tile.building)].find(f => f.id === part)
    assert.equal(match(other, other.loadGeometry(), 1036205), undefined)
  }
  near(top(25, 6).y, 30.2)
})

test('fifteen pier intervals, two lights per bay and paired panels split by a recess', () => {
  const w = Math.hypot(57, 100) * TILE / 4096 / 15
  for (let i = 0; i < 15; i++) {
    const x = w * (i + 0.5)
    near(front(w * i + 0.2, 21).z, 0.38)
    for (const dx of [-0.52, 0.52]) near(front(x + dx, 21).kind, 9.375)
    near(front(x, 21).z, 0.147)
    for (const y of [10.55, 14.95, 19.25, 23.82]) {
      near(front(x, y).z, 0.17)
      for (const dy of [-0.4, 0.4]) near(front(x, y + dy).z, 0.19)
    }
  }
})

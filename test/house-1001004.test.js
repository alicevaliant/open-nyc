import test from 'node:test'
import assert from 'node:assert/strict'
import { rotatedPoints, assertTriangleAreas, meshProbe } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1001004.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1001004))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1001004)(m)
const { position, index, detail } = m.pack()
const points = rotatedPoints(position, spec.ring)

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 220, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('60 Wall: only the cross-shaped 205 m part switches', () => {
  for (const part of features(tile.building)) {
    if (![2761751540, 2742784820, 2742784792].includes(part.id)) continue
    for (const ring of part.loadGeometry()) assert.equal(match(part, [ring], spec.bin), undefined)
  }
  assert.ok(index.length <= 36000)
  assertTriangleAreas(points, index, 1e-9)
  near(top(21, 1).y, 205.48)
  assert.equal(top(-3, 3), undefined)
})

test('60 Wall: ribbons turn into folded shafts either side of the recessed curtain', () => {
  near(front(3, 160).z, 0.37)
  near(front(3, 158).z, 0.08)
  near(front(3.5, 158).kind, 9.375)
  near(front(3, 163).z, 1.04)
  near(front(8, 163).z, 1.04)
  near(front(21.5, 163).z, 0.056)
  near(front(21.5, 164).z, 0.02)
  near(front(21.5, 164).kind, 9.375)
  near(front(21.5, 204).z, 1.36)
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { rotatedPoints, meshProbe } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1001060.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature &&
  f.loadGeometry().some(r => match(f, [r], spec.bin)))
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1001060))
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


test('West Street: narrow sidelights and wide center below eight stacks', () => {
  assert.ok(position.every(Number.isFinite))
  assert.ok(index.length < 36000)
  for (const x of [5.41, 8.68, 13, 17.18, 20.94]) {
    const head = front(x + 0.36, 7.42)
    near(head.z, -0.445)
    near(head.kind, 9.375)
  }
  near(front(14.48, 3.92).z, -0.27)
  near(front(7.12, 2).z, 0.13)
  for (const x of [1.76, 5.41, 8.68, 11.53, 14.18, 17.18, 20.94, 24.32]) {
    for (const y of [12, 30, 51]) near(front(x, y).z, -0.19)
    near(front(x, 10).z, 0.09)
  }
})

test('West Street: only the measured terrace, no duplication of the upper or flanking map parts', () => {
  near(top(1.5, 9).y, 54.32)
  near(top(14, 6).y, 54.32)
  assert.equal(top(14, 22), undefined)
  assert.equal(top(-3, 7), undefined)
  assert.equal(top(29, 6), undefined)
  near(probe([-3, 33.48, -2.1], [1, 0, 0]).kind, 9.375)
  near(probe([-3, 18, -2.1], [1, 0, 0]).kind, 0)
})

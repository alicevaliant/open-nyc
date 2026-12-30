import test from 'node:test'
import assert from 'node:assert/strict'
import { rotatedPoints, assertTriangleAreas, meshProbe } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1003388.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const selected = [...features(tile.building)]
  .filter(f => f.id === spec.feature)
  .flatMap(f => f.loadGeometry().filter(r => match(f, [r], spec.bin)).map(r => [f, [r]]))
assert.equal(selected.length, 1)
const [[feature, rings]] = selected
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1003388)(m)
const { position, index, detail } = m.pack()
const points = rotatedPoints(position, spec.ring)

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 40, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('exact ring packs within budget without collapsed faces', () => {
  assert.ok(index.length < 36000 && position.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-9)
})

test('Oliver Street: two freestanding shafts and portico with a deep red door', () => {
  const mid = 11.36455
  for (const x of [mid - 2.21, mid + 2.21]) {
    assert.ok(Math.abs(front(x, 6).z + 0.27) < 0.015)
    near(front(x, 11.26).z, -0.07)
  }
  near(front(mid + 0.08, 4.58).z, -4.27)
  near(front(mid, 9).z, -4.53)
  near(top(mid, -0.18).y, 18.1)
  near(top(mid, -2.6).y, 0.332)
  assert.equal(top(mid, -3.4), undefined)
})

test('two slopes carry through the tapered block, below the former flat 19 m slab', () => {
  for (const d of [3, 15, 25]) {
    assert.ok(Math.abs(top(11.4, d).y - 17.7) < 0.15)
    for (const x of [1, 21.8]) assert.ok(Math.abs(top(x, d).y - 14.7) < 0.2)
  }
  assert.equal(top(11, 29), undefined)
})

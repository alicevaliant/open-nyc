import test from 'node:test'
import assert from 'node:assert/strict'
import { rotatedPoints, meshProbe } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/2098784.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 2098784))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 2098784)(m)
const { position, index, detail } = m.pack()
const points = rotatedPoints(position, spec.ring)

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 80, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.005, `${a} vs ${b}`)

test('2098784: only the nominated ring builds a finite mesh within budget', () => {
  assert.equal(match(feature, [rings[0].slice(1)], spec.bin), undefined)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length > 0 && index.length <= 36000, `${index.length/3} triangles`)
})

test('Kingsbridge: twin cone tips flank the raised gate, with monitored shed behind', () => {
  for (const x of [-2.2, 16.55]) near(top(x, -4.4).y, 43)
  near(top(6, 5).y, 17.95)
  near(top(6, 20).y, 25)
  near(top(6, 59.7).y, 39.13)
  near(top(6, 100).y, 24.63)
  assert.ok(front(-22.2, 10).kind > 9.125)
  assert.equal(front(-21, 10).kind, 0)
  assert.ok(front(8.1, 29).kind > 9.125)
})

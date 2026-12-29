import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import { TILE } from '../src/geo.js'
import spec from '../surveys/1076192.json' with { type: 'json' }

const batch = new Batch()
const tile = decode(gunzipSync(readFileSync(new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url))))
const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
const fit = studiesFor(spec.tile.join(','))
const matches = feature.loadGeometry().filter((r) => fit(feature, [r], spec.bin))
assert.equal(matches.length, 1)
fit(feature, matches, spec.bin)(batch)
const { position, index } = batch.pack()
const [[x0, z0], [x1, z1]] = spec.ring
const length = Math.hypot(x1 - x0, z1 - z0), u = (x1 - x0) / length, v = (z1 - z0) / length
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - (x0 * TILE) / 4096, z = position[i + 2] - (z0 * TILE) / 4096
  points.push(new Vector3(x * u + z * v, position[i + 1] + 0.68, x * v - z * u))
}
test('47th Street: stepped shoulders, slots and high central parapet', () => {
  assert.ok(index.length / 3 < 12000)
  const near = (y, d) => points.some(p => Math.abs(p.y - y) < .01 && Math.abs(p.z - d) < .01)
  assert.ok(near(42.75, 0))
  assert.ok(near(51.4, 3))
  assert.ok(near(62.3, 4.8))
  assert.ok(near(74.14, 8))
  const slots = points.filter(p => Math.abs(p.y - 66.076) < .01 && Math.abs(p.z - 7.94) < .01)
  assert.equal(slots.length, 12) // two lower corners per pane, three pairs
})

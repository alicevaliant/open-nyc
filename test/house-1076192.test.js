import { test } from 'node:test'
import assert from 'node:assert/strict'
import { inwardPoints } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1076192.json' with { type: 'json' }

const batch = new Batch()
const tile = decode(gunzipSync(readFileSync(new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url))))
const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
const fit = studiesFor(spec.tile.join(','))
const matches = feature.loadGeometry().filter((r) => fit(feature, [r], spec.bin))
assert.equal(matches.length, 1)
fit(feature, matches, spec.bin)(batch)
const { position, index } = batch.pack()
const points = inwardPoints(position, spec.ring)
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

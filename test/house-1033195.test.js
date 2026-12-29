import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { classifyRings } from '@mapbox/vector-tile'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import { indexSurface } from '../src/surfaces.js'
import spec from '../surveys/1033195.json' with { type: 'json' }

test('263 West 86th Street: exact part selection and packed roof profile', () => {
  const path = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
  const tile = decode(gunzipSync(readFileSync(path)))
  const feature = [...features(tile.building)].find(f => f.id === spec.feature)
  const select = studiesFor(spec.tile.join(','))
  const matches = classifyRings(feature.loadGeometry()).filter(r => select(feature, r, spec.bin))
  assert.equal(matches.length, 1)
  const [rings] = matches
  assert.equal(select(feature, rings, 0), undefined)
  const changed = rings[0].map(({ x, y }) => ({ x, y }))
  changed[1].x++
  assert.equal(select(feature, [changed], spec.bin), undefined)
  const batch = new Batch()
  select(feature, rings, spec.bin)(batch)
  const { position, detail, index } = batch.pack()
  assert.ok(index.length <= 3 * 12000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  const [a, b] = spec.ring, dx = b[0] - a[0], dz = b[1] - a[1], span = Math.hypot(dx, dz)
  const local = position.slice()
  for (let i = 0; i < position.length; i += 3) {
    const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
    local.set([(dx * x + dz * z) / span, position[i + 1] + 0.68, (dx * z - dz * x) / span], i)
  }
  const roof = indexSurface(local, index)
  const at = (x, z, y) => assert.ok(Math.abs(roof(x, z) - y) < 0.04, `${x},${z}: ${roof(x,z)} vs ${y}`)
  at(-3.45, -1.495, 41.21)
  at(-2.94, -21.77, 30.06)
  at(9, -12.02, 24.66)
  at(9, -8.02, 21.66)
  at(32, -24, 15.68)
  at(-6, -12, 12.94)
  at(-3.64, 3.04, 9.34)
  assert.equal(roof(-3.45, 4, -2), -2)
})

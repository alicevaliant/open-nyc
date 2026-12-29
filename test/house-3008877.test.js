import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { classifyRings } from '@mapbox/vector-tile'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import { indexSurface } from '../src/surfaces.js'
import spec from '../surveys/3008877.json' with { type: 'json' }

test('685 Columbia Street: exact part selection and packed roof profile', () => {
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
    local.set([(dx * x + dz * z) / span, position[i + 1] + 0.9, (dx * z - dz * x) / span], i)
  }
  const roof = indexSurface(local, index)
  const at = (x, z, y) => assert.ok(Math.abs(roof(x, z) - y) < 0.04, `${x},${z}: ${roof(x,z)} vs ${y}`)
  at(4, -11, 51.36)
  at(42, -8, 37.27)
  at(90, -11, 57.92)
  at(61, -26, 33.61)
  at(92, 3.1, 15.4)
  at(151, 7.6, 32.18)
  assert.equal(roof(24, 1, -2), -2)
  // Sample the skin at 12 m, looking into the west wall from the path.
  const side = local.slice()
  for (let i = 0; i < side.length; i += 3) {
    side[i + 1] = local[i + 2]
    side[i + 2] = -local[i + 1]
  }
  const spanAt = indexSurface(side, index)
  assert.ok(Math.abs(spanAt(10.08, -12) + 0.21) < 0.02) // projecting downpipe
  for (const x of [4.602, 11.926, 15.588]) {
    assert.ok(Math.abs(spanAt(x, -12)) < 0.03)
    assert.ok(spanAt(x + 1.831, -12) < -0.4)
  }
})

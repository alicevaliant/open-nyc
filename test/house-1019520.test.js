import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import { indexSurface } from '../src/surfaces.js'
import spec from '../surveys/1019520.json' with { type: 'json' }

test('220 East 15th: fluted portico, three tiers of lights and recessed high roof', () => {
  const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
  const tile = decode(gunzipSync(readFileSync(file)))
  const match = studiesFor(spec.tile.join(','))
  const feature = [...features(tile.building)].find(f => f.id === spec.feature)
  const rings = feature.loadGeometry().filter(r => match(feature, [r], spec.bin))
  assert.equal(rings.length, 1)
  assert.equal(match(feature, rings, 0), undefined)
  const m = new Batch()
  match(feature, rings, spec.bin)(m)
  const { position, index, detail } = m.pack()
  assert.ok(index.length / 3 <= 12000 && position.every(Number.isFinite))
  const [a, b] = spec.ring
  const angle = Math.atan2(b[1] - a[1], b[0] - a[0])
  const u = Math.cos(angle), v = Math.sin(angle), glass = []
  for (let i = 0; i < position.length; i += 3) {
    const x = position[i] - a[0] * TILE / 4096, z = position[i+2] - a[1] * TILE / 4096
    position.set([u*x + v*z, position[i+1] + .68, u*z - v*x], i)
    if (detail[i+2] > 9.125) glass.push(position.slice(i, i+3))
  }
  const surface = indexSurface(position, index)
  for (const [x, z, h] of [[4, 1, 8.45], [4, -.2, 23.45], [4, -3, 22.6],
    [4, -8, 30.3], [3, -12, 31.36], [8, -15, 27.9], [4, -21, 22.6], [4, -27.6, 24.72]]) {
    assert.ok(Math.abs(surface(x, z) - h) < .002)
  }
  for (const left of [2.23, 4.165, 6.44]) {
    for (const top of [11.63, 16.53, 20.93]) {
      assert.ok(glass.some(([x, y, z]) => Math.hypot(x-left, y-top, z-.037) < .002))
    }
  }
})

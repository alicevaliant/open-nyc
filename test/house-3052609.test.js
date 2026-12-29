import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { indexSurface } from '../src/surfaces.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/3052609.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const feature = [...features(decode(gunzipSync(readFileSync(file))).building)].find(f => f.id === spec.feature)
const select = studiesFor(spec.tile.join(','))
const matches = feature.loadGeometry().filter(r => select(feature, [r], spec.bin))

test('480–482 Nostrand Avenue: only one part of the tile feature matches this BIN', () => {
  assert.equal(matches.length, 1)
  assert.equal(select(feature, matches, spec.bin + 1), undefined)
  const edited = matches[0].map(({ x, y }) => ({ x, y }))
  edited[2].x++
  assert.equal(select(feature, [edited], spec.bin), undefined)
})

test('480–482 Nostrand Avenue: conical roofs, raised pavilion and recessed entrance', () => {
  const batch = new Batch()
  select(feature, matches, spec.bin)(batch)
  const { position, index, detail } = batch.pack()
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length / 3 <= 12000)
  const [a, b] = spec.ring, dx = b[0] - a[0], dz = b[1] - a[1], w = Math.hypot(dx, dz)
  const front = position.slice()
  for (let i = 0; i < position.length; i += 3) {
    const x = position[i] - a[0] * TILE / 4096, z = position[i+2] - a[1] * TILE / 4096
    const u = (x * dx + z * dz) / w, d = (z * dx - x * dz) / w, h = position[i+1] + 0.68
    position.set([u, h, d], i)
    front.set([u, d, h], i)
  }
  const roof = indexSurface(position, index), face = indexSurface(front, index)
  const close = (a, b) => assert.ok(Math.abs(a - b) < 0.035, `${a} vs ${b}`)
  close(roof(-6.08, -2.38), 23.9)
  close(roof(15.48, -2.73), 23.9)
  close(roof(4.85, -4.7), 23.95)
  close(roof(4.85, -8.4), 21.32)
  close(roof(6.25, -13.12), 18.39)
  assert.equal(roof(-0.45, -13, -2), -2) // narrow slot, not filled by the rear deck
  close(face(4.24, 2.85), -1.3) // entrance recessed behind twin columns
  close(face(2.55, 2.85), 0.40)
  close(face(4.24, 10.2), 0.208)
  close(face(5.57, 16.41), 0.078)
})

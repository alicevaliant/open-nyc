import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { indexSurface } from '../src/surfaces.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1015150.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const feature = [...features(decode(gunzipSync(readFileSync(file))).building)].find(f => f.id === spec.feature)
const select = studiesFor(spec.tile.join(','))
const matches = feature.loadGeometry().filter(r => select(feature, [r], spec.bin))

test('130 West 30th Street: only one part of the tile feature matches this BIN', () => {
  assert.equal(matches.length, 1)
  assert.equal(select(feature, matches, spec.bin + 1), undefined)
  const edited = matches[0].map(({ x, y }) => ({ x, y }))
  edited[2].x++
  assert.equal(select(feature, [edited], spec.bin), undefined)
})

test('130 West 30th Street: bronze entrance, paired stone beasts, upper glazing and laser setbacks', () => {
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
  close(roof(10, -0.6), 34.84)
  close(roof(10, -2.34), 48.57)
  close(roof(10, -5.3), 59.38)
  close(roof(10, -8.25), 66.48)
  close(roof(3.5, -10.2), 70.43)
  close(roof(22.8, -10.2), 73.78)
  close(roof(10, -17.5), 75.72)
  close(roof(14, -14.6), 78.22)
  close(face(21.52, 1.71), -1.06)
  close(face(20, 1.71), 0.051)
  for (const x of [19.73, 24.13]) assert.ok(face(x, 6.98) > 0.68)
  for (const x of [4,6,8,10,12,14,16,18,22.1]) close(face(x, 9.13), -0.139)
})

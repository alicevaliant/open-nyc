import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import { indexSurface } from '../src/surfaces.js'
import spec from '../surveys/1037547.json' with { type: 'json' }

test('212 East 42nd: upper ribbon lights, projecting piers and notched roof', () => {
  const url = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
  const tile = decode(gunzipSync(readFileSync(url)))
  const feature = [...features(tile.building)].find(f => f.id === spec.feature)
  const match = studiesFor(spec.tile.join(','))
  const rings = feature.loadGeometry()
  assert.equal(match(feature, rings, 0), undefined)
  const m = new Batch()
  match(feature, rings, spec.bin)(m)
  const { position, detail, index } = m.pack()
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  const [a, b] = spec.ring, local = position.slice(), glass = []
  const angle = Math.atan2(b[1] - a[1], b[0] - a[0]), axis = new Vector3(0, 1, 0)
  for (let i = 0; i < position.length; i += 3) {
    const point = new Vector3(position[i] - a[0] * TILE / 4096, position[i + 1] + 0.68,
      position[i + 2] - a[1] * TILE / 4096).applyAxisAngle(axis, angle)
    local.set(point.toArray(), i)
    if (detail[i + 2] > 9.125) glass.push(point)
  }
  const top = indexSurface(local, index)
  // No glass in the independent podium, one quad per light above it.
  assert.equal(glass.length, 5 * 6 * 33 * 4)
  assert.ok(glass.every(p => p.y >= 20.199 && p.y < 114.67 && Math.abs(p.z - 0.04) < 0.001))
  const sills = glass.filter(p => Math.abs(p.y - 20.2) < 0.001)
  assert.equal(sills.length, 60)
  for (const x of [0.554, 1.42, 2.494, 3.464, 4.434, 5.508, 6.374])
    assert.ok(sills.some(p => Math.abs(p.x - x) < 0.002))
  for (const [x, z] of [[13, -3], [7, -28]]) assert.ok(Math.abs(top(x, z) - 115.31) < 0.01)
  for (const [x, z] of [[12, 4], [27, -26]]) assert.equal(top(x, z, -2), -2)
  assert.ok(top(7, 0.25) > 115) // pale pier projects past the glass
})

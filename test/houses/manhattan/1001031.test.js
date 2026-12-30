import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { classifyRings } from '@mapbox/vector-tile'
import { TILE } from '../../../src/geo.js'
import { Batch, decode, features } from '../../../src/tiles.js'
import { studiesFor } from '../../../src/study.js'
import { indexSurface } from '../../../src/surfaces.js'
import spec from '../../../surveys/1001031.json' with { type: 'json' }

function packed() {
  const tile = new URL(`../../../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
  const lookup = studiesFor(spec.tile.join(','))
  const feature = [...features(decode(gunzipSync(readFileSync(tile))).building)].find(f => f.id === spec.feature)
  const draws = []
  for (const rings of classifyRings(feature.loadGeometry())) {
    const draw = lookup(feature, rings, spec.bin)
    assert.equal(lookup(feature, rings, 0), undefined)
    if (draw) draws.push(draw)
  }
  assert.equal(draws.length, 1)
  const batch = new Batch()
  draws[0](batch)
  const mesh = batch.pack()
  assert.ok(mesh.index.length <= 36000 && mesh.position.every(Number.isFinite))
  return mesh
}

function panes({ position, detail }, edge) {
  const a = spec.ring[edge], b = spec.ring[(edge + 1) % spec.ring.length]
  const angle = Math.atan2(b[1] - a[1], b[0] - a[0]), u = Math.cos(angle), v = Math.sin(angle)
  const width = Math.hypot(b[0] - a[0], b[1] - a[1]) * TILE / 4096
  const points = []
  for (let i = 0; i < position.length; i += 3) {
    if (detail[i + 2] <= 9.125) continue
    const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
    const depth = x * v - z * u
    if (x * u + z * v > 0 && x * u + z * v < width && depth > 0.1 && depth < 0.8) points.push({ axis: x * u + z * v, height: position[i + 1] + 0.68, depth })
  }
  return points
}

test('64 Trinity Place: six pairs plus single ends, projecting course and retained shop plane', () => {
  const mesh = packed(), points = panes(mesh, 0)
  assert.equal(points.length, 20 * 14 * 4)
  const row = points.filter(p => Math.abs(p.height - 70.39) < 0.01)
  assert.equal(row.length, 28)
  for (const axis of [3.22, 6.54, 8.32, 39.7])
    assert.ok(row.some(p => Math.abs(p.axis - axis - 0.61) < 0.005))
  const roof = indexSurface(mesh.position, mesh.index)
  const at = (x, z) => roof(x * TILE / 4096, z * TILE / 4096, -2)
  assert.equal(at(-1710, 1470), 83)
  assert.equal(at(-1721, 1417), -2)
  // At midspan, 0.55 m out: cornice rather than the separate upper setback.
  assert.ok(Math.abs(at(-1687 + 1.09, 1459 + 0.54) - 75.4) < 0.01)
  const { position, detail } = mesh
  const start = position.findIndex((v, j) => j % 3 === 0 && Math.abs(v + 1666 * TILE / 4096) < 0.001 &&
    Math.abs(position[j + 2] - 1417 * TILE / 4096) < 0.001 && position[j + 1] === -2 && detail[j] === -7.5)
  assert.ok(start >= 0)
  assert.equal(detail[start + 3], 7.5)
  assert.equal(detail[start + 2], 1.2313232421875) // original retail material, 3.21875 m pitch
  assert.ok(Math.abs(position[start + 7] - 5.7575) < 0.001)
})

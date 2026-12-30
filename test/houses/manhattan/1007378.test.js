import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { classifyRings } from '@mapbox/vector-tile'
import { TILE } from '../../../src/geo.js'
import { Batch, decode, features } from '../../../src/tiles.js'
import { studiesFor } from '../../../src/study.js'
import { indexSurface } from '../../../src/surfaces.js'
import spec from '../../../surveys/1007378.json' with { type: 'json' }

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

test('Sixth and Dominick: four upper tiers and a recessed portal on either side of the corner', () => {
  const mesh = packed()
  for (const [edge, count, axis] of [[0, 5, 36.1], [1, 4, 5.3], [22, 1], [3, 1]]) {
    const points = panes(mesh, edge)
    assert.equal(points.filter(p => p.height > 6).length, 4 * 4 * count)
    if (axis) {
      const portal = points.filter(p => p.depth > 0.55)
      assert.equal(portal.length, 4)
      assert.ok(Math.abs(portal.reduce((s, p) => s + p.axis, 0) / 4 - axis) < 0.01)
    }
  }
  const height = indexSurface(mesh.position, mesh.index)
  const at = (x, z) => height(x * TILE / 4096, z * TILE / 4096, -2) + 0.68
  assert.ok(Math.abs(at(-185, -2610) - 24.68) < 0.01)
  assert.ok(at(-169, -2628) > 27)
  assert.ok(at(-220, -2610) < 0) // separate low wing
})

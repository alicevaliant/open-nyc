import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1039787.json' with { type: 'json' }

test('317 E 52: only the west BIN gets the stepped roof and partial screen', () => {
  const url = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
  const tile = decode(gunzipSync(readFileSync(url)))
  const feature = [...features(tile.building)].find(f => f.id === spec.feature)
  const match = studiesFor(spec.tile.join(','))
  const rings = feature.loadGeometry()
  const accepted = rings.filter(r => match(feature, [r], spec.bin))
  assert.equal(accepted.length, 1)
  assert.equal(match(feature, accepted, 1039788), undefined)
  const east = rings.find(r => r.some(p => p.x === 6961 - 4096 && p.y === -10290 + 12288))
  assert.ok(east)
  assert.equal(match(feature, [east], spec.bin), undefined)
  const batch = new Batch()
  match(feature, accepted, spec.bin)(batch)
  const { index, position, detail } = batch.pack()
  assert.ok(index.length > 0 && index.length <= 12000 * 3)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  const points = []
  for (let i = 0; i < position.length; i += 3) {
    const dx = position[i] - 6938 * TILE / 4096, dz = position[i + 2] + 10303 * TILE / 4096
    const x = (11*dx + 6*dz) / Math.sqrt(157), z = (11*dz - 6*dx) / Math.sqrt(157)
    assert.ok(x >= -.001 && x <= 5.672 && z < .4)
    points.push([x, position[i+1] + .68, z, detail[i+2]])
  }
  for (const h of [5.18, 16.2, 19.69]) assert.ok(points.some(([,y,,k]) => k === 5 && Math.abs(y-h) < .001))
  assert.equal(points.filter(([,,,k]) => k > 9.125).length, 9 * 4)

  // Compare actual vertex projections to photo marks (front plane only).
  for (const [x0, y0, u, v] of spec.fit.controls) {
    const vertex = points.find(([x,y]) => Math.hypot(x-x0,y-y0) < .001)
    assert.ok(vertex, `missing ${x0},${y0}`)
    const [x,y] = vertex
    const w = 1 - .011665948*x + .016828747*y
    const px = (26.56439*x + 5.68847*y + 42) / w
    const py = (-6.38887*x - 22.541675*y + 634) / w
    assert.ok(Math.hypot(px-u,py-v) < 6, `projection near ${u},${v}`)
  }
})

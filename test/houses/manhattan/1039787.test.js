import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseFeature } from '../../../support/house-mesh.js'
import { TILE } from '../../../src/geo.js'
import { Batch } from '../../../src/tiles.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/1039787.json' with { type: 'json' }

test('317 E 52: only the west BIN gets the stepped roof and partial screen', () => {
  const feature = loadHouseFeature(spec)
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

  // The porch wall returns into each gate; the thin ring stands proud between them.
  const has = (x, y, z) => points.some(([u,v,w]) => Math.hypot(x-u, y-v, z-w) < .001)
  for (const x of [.7, 1.6, 3.03, 3.71]) {
    for (const y of [.43, 2.54]) assert.ok(has(x,y,-1.24) && has(x,y,-1.39))
  }
  assert.ok(has(2.34, 2.02, -1.195) && has(2.34, 2.03, -1.24))

  // West ribbons end at the grey panel, well short of the tall blade.
  for (const y of [4.4, 7.64, 10.72, 13.45]) {
    assert.ok(points.some(([x,h,,k]) => k > 9.125 && Math.hypot(x-3.01, h-y) < .001))
    assert.ok(has(1.08,y,-.024) && has(2.45,y,-.024))
  }

  assert.ok(has(4.24,17.92,.18) && has(5.04,17.36,.18), 'two raised rails between the blades')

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

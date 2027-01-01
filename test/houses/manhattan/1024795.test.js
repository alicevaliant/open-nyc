import test from 'node:test'
import assert from 'node:assert/strict'
import { assertTriangleAreas, loadHouseTile, meshProbe, outwardPoints } from '../../../support/house-mesh.js'
import { TILE } from '../../../src/geo.js'
import { Batch, features } from '../../../src/tiles.js'
import { studiesFor } from '../../../src/study.js'
import { indexSurface } from '../../../src/surfaces.js'
import spec from '../../../surveys/1024795.json' with { type: 'json' }

test('750 Seventh: paired lights below the three north-facing rakes; fin remains separate', () => {
  const tile = loadHouseTile('4824-6157')
  const match = studiesFor('4824,6157'), batch = new Batch()
  const chosen = []
  for (const feature of features(tile.building)) {
    for (const ring of feature.loadGeometry()) {
      const draw = match(feature, [ring], spec.bin)
      if (draw) {
        assert.equal(match(feature, [ring], 0), undefined)
        chosen.push(feature.id)
        draw(batch)
      }
    }
  }
  assert.deepEqual(chosen, [2615264582])
  const { position, detail, index } = batch.pack()
  assert.ok(position.every(Number.isFinite) && index.length < 36000)
  const local = position.slice(), span = Math.hypot(67, 35), panes = []
  for (let i = 0; i < position.length; i += 3) {
    const dx = position[i] - 3789 * TILE / 4096, dz = position[i + 2] + 11564 * TILE / 4096
    const x = (-67 * dx - 35 * dz) / span, z = (35 * dx - 67 * dz) / span
    const h = position[i + 1] + 0.68
    assert.ok(h <= 148.21 && z <= 0.181)
    local.set([x, h, z], i)
    if (detail[i + 2] !== 9.375 || Math.abs(z + 2) > 0.002) continue
    // Planar preview fit to the staggered shoulders, not to window openings.
    const d = 1 + 0.00089835 * x + 0.00254014 * h
    panes.push([(234.59 + 11.5409 * x - 0.79126 * h) / d,
      (1460.7 + 0.8687 * x - 7.98666 * h) / d])
  }
  for (const [x, y] of [[177, 286], [193, 315], [230, 345], [326, 246]]) {
    assert.ok(panes.some(([u, v]) => Math.hypot(x - u, y - v) < 5), `${x}, ${y}`)
  }
  // At photo x ≈ 163, the left crown rake has two transverse seams
  // (y ≈ 274 and 262) and three glazed courses, all on the same slope.
  const points = outwardPoints(position, spec.ring)
  assertTriangleAreas(points, index, 0.00001)
  const probe = meshProbe(points, index, detail)
  for (const [y, kind] of [[136.5, 9.375], [136.94, 0], [138.2, 9.375], [139.22, 0], [139.75, 9.375]]) {
    const hit = probe([8.2, y, 1], [0, 0, -1])
    assert.equal(hit.kind, kind)
    assert.ok(Math.abs(hit.z + 2 + (y - 136.2) / 4) < 0.002)
  }
  // Probe from the east, away from the dark cheek at the front edge.
  for (const [y, x] of [[68, 0], [90, 2.65], [121, 4.9]]) {
    const hit = probe([-1, y, -5], [1, 0, 0])
    assert.equal(hit.kind, 9.375)
    assert.ok(Math.abs(hit.x - x) < 0.01)
  }
  // One grille course (photo y ≈ 257–235), not two. The deck steps back
  // above both this screen and the middle rake, but not above the west end.
  for (let i = 0; i < 8; i++) {
    const y = 140.35 + i * 0.5
    assert.ok(Math.abs(probe([8.2, y, 1], [0, 0, -1]).z + 3) < 0.002)
    assert.ok(Math.abs(probe([8.2, y + 0.25, 1], [0, 0, -1]).z + 2.86) < 0.002)
  }
  for (const x of [8.2, 19]) {
    assert.ok(Math.abs(probe([x, 146, 1], [0, 0, -1]).z + 8) < 0.002)
  }
  assert.ok(Math.abs(probe([10.35, 143, 1], [0, 0, -1]).z + 2.81) < 0.002)
  for (const [d, x] of [[5, 27.15], [9, 4.9]]) {
    assert.ok(Math.abs(probe([-1, 146, -d], [1, 0, 0]).x - x) < 0.01)
  }
  const height = indexSurface(local, index)
  for (const [x, h] of [[8, 144.2], [19, 144.2], [30, 148.2]]) {
    assert.ok(Math.abs(height(x, -5) - h) < 0.01)
  }
  for (const [x, h] of [[1, 76.2], [3, 108.2], [7, 148.2]]) {
    assert.ok(Math.abs(height(x, -10) - h) < 0.01)
  }
  for (const [x, h] of [[8, 138.2], [19, 142.2], [30, 146.2]]) {
    assert.ok(Math.abs(height(x, -2.5) - h) < 0.35)
  }
})

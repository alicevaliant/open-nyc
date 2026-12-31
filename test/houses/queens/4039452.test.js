import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseTile } from '../../../support/house-mesh.js'
import { Batch, features } from '../../../src/tiles.js'
import { TILE } from '../../../src/geo.js'
import { studiesFor } from '../../../src/study.js'
import { indexSurface } from '../../../src/surfaces.js'
import spec from '../../../surveys/4039452.json' with { type: 'json' }

const tile = loadHouseTile('4829-6158')
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const study = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry().filter(ring => study(feature, [ring], spec.bin))
const batch = new Batch()
study(feature, rings, spec.bin)(batch)
const { position, index, detail } = batch.pack()

test('4039452: only the verified ground ring dispatches', () => {
  assert.equal(rings.length, 1)
  assert.equal(feature.properties.render_min_height, 0)
  assert.ok(!study(feature, rings, spec.bin + 1))
  assert.ok(!study(feature, [rings[0].slice(1)], spec.bin))
  assert.ok(index.length / 3 < 12000)
  assert.ok(position.every(Number.isFinite))
})

test('4039452: unequal parallel pitches, low transverse link and stepped end', () => {
  const height = indexSurface(position, index)
  for (const [u, v, elevation] of [[20, 10.35, 21.51], [20, 15.35, 18.26],
    [12, 40.65, 22.58], [12, 45.65, 16.78], [24.75, 25, 16.62],
    [36, 10, 16.67], [36, 18, 14.85], [5, 18, 20.36]]) {
    const x = spec.ring[0][0] * TILE / 4096 + (u - 39.08 + v - 20.32) / Math.SQRT2
    const z = spec.ring[0][1] * TILE / 4096 + (v - 20.32 - u + 39.08) / Math.SQRT2
    assert.ok(Math.abs(height(x, z) + .68 + 11.55 - elevation) < .005)
  }
})

test('4039452: two gridded lights at the observed unequal head heights', () => {
  const [[a, b], [c, d]] = spec.ring
  const span = Math.hypot(c - a, d - b)
  const panes = []
  for (let i = 0; i < detail.length; i += 3) {
    if (detail[i + 2] !== 9.375) continue
    const x = position[i] - a * TILE / 4096, z = position[i + 2] - b * TILE / 4096
    panes.push([((c - a) * x + (d - b) * z) / span, position[i + 1] + .68])
  }
  assert.equal(panes.length, 8)
  for (const [center, top] of [[2.63, 1.88], [7.03, 2.78]]) {
    assert.equal(panes.filter(([x, y]) => Math.abs(x - center) < .58 && Math.abs(y - top) < .001).length, 2)
  }
})

test('4039452: two inset sashes behind the cemetery wall, with projecting sills and returned copings', () => {
  // Sample along the wall normal; a continuous wall behind false panes
  // would intercept the ray at zero instead of the recessed glazing.
  const [[a, b], [c, d]] = spec.ring
  const span = Math.hypot(c - a, d - b)
  const local = new Float32Array(position.length)
  for (let i = 0; i < position.length; i += 3) {
    const x = position[i] - a * TILE / 4096, z = position[i + 2] - b * TILE / 4096
    local[i] = ((c - a) * x + (d - b) * z) / span
    local[i + 1] = ((c - a) * z - (d - b) * x) / span
    local[i + 2] = position[i + 1] + .68
  }
  const depth = indexSurface(local, index)
  for (const [center, sill] of [[2.63, .24], [7.03, .57]]) {
    assert.ok(Math.abs(depth(center + .3, sill + .45) + .22) < .002)
    assert.ok(Math.abs(depth(center, sill + .45) + .19) < .002)
    assert.ok(Math.abs(depth(center + .8, sill + .45)) < .002)
    assert.ok(depth(center, sill - .05) > .1)
  }
  const height = indexSurface(position, index)
  for (const [v, h] of [[20.42, 3.43], [15.55, 5.25]]) {
    const x = a * TILE / 4096 + (35 - 39.08 + v - 20.32) / Math.SQRT2
    const z = b * TILE / 4096 + (v - 20.32 - 35 + 39.08) / Math.SQRT2
    assert.ok(Math.abs(height(x, z) + .68 - h) < .002)
  }
})

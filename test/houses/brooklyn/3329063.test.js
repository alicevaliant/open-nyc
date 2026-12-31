import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseTile, assertTriangleAreas } from '../../../support/house-mesh.js'
import { Ray, Vector3 } from 'three'
import { Batch, features } from '../../../src/tiles.js'
import { studiesFor } from '../../../src/study.js'
import { TILE } from '../../../src/geo.js'
import spec from '../../../surveys/3329063.json' with { type: 'json' }

const tile = loadHouseTile(spec.tile.join('-'))
const study = studiesFor(spec.tile.join(','))
const matches = []
for (const f of features(tile.building)) {
  if (f.id !== spec.feature) continue
  for (const ring of f.loadGeometry()) {
    const draw = study(f, [ring], spec.bin)
    if (draw) matches.push(draw)
    assert.equal(study(f, [ring], 0), undefined)
  }
}
assert.equal(matches.length, 1)
const batch = new Batch()
matches[0](batch)
const { position, detail, index } = batch.pack()
const points = []
// Undo the city transform: x along the photographed front, y above grade, d inward.
const [[x0, z0], [x1, z1]] = spec.ring
const span = Math.hypot(x1 - x0, z1 - z0), u = (x1 - x0) / span, v = (z1 - z0) / span
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - (x0 * TILE) / 4096, z = position[i + 2] - (z0 * TILE) / 4096
  points.push(new Vector3(u * x + v * z, position[i + 1] + 2, v * x - u * z))
}
function hit(x, y, d, roof = false) {
  const ray = new Ray(new Vector3(x, y, d), roof ? new Vector3(0, -1, 0) : new Vector3(0, 0, 1))
  const p = new Vector3()
  let best
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, p)) continue
    const distance = p.distanceTo(ray.origin)
    if (!best || distance < best.distance) best = { distance, y: p.y, d: p.z, kind: detail[3 * a + 2] }
  }
  return best
}
const top = (x, d) => hit(x, 60, d, true)?.y
function near(actual, expected, eps = 0.006) {
  assert.ok(Math.abs(actual - expected) < eps, `${actual} vs ${expected}`)
}

test('3329063: exact shell selected, no degenerate triangles after packing', () => {
  assert.ok(index.length / 3 < 12000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.equal(spec.bin, 3329063)
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})

test('Parish house: intersecting roofs and pyramidal cap', () => {
  near(top(6.69, 3), 11.57)
  near(top(4, 3), 11.57 - (6.69-4)*6.26/6.04)
  near(top(16, 8.79), 11.36)
  near(top(13.91, 2.11), 18.51)
  near(top(-.41, -.48), 5.02)
})

test('Tracery, clerestory slots and porch setback', () => {
  for (const x of [3.57, 4.21, 6.24, 7.16, 9.19, 9.72]) {
    const light = hit(x, 3.31, -1)
    near(light.d, -.032)
    assert.equal(light.kind, 9.375)
  }
  for (const x of [13.12, 14.68]) assert.equal(hit(x, 8.82, -1).kind, 9.375)
  near(hit(-.72, 2.34, -1).d, 1.956)
  near(hit(-1.98, 2.34, -1).d, -.56)
})

test('Northwest gable: glass through the eave line, three uneven rails and a blind niche', () => {
  // Both lights extend above the roof spring; the roundel also shows glazing, not brick.
  for (const [x, y] of [[6.24, 5.75], [7.16, 6.28], [6.7, 6.7]]) {
    const pane = hit(x, y, -1)
    assert.equal(pane.kind, 9.375)
    near(pane.d, -.032)
  }
  for (const y of [2.72, 3.74, 5.48]) near(hit(6.22, y, -1).d, -.082)
  assert.equal(hit(6.22, 4.67, -1).kind, 9.375)
  for (const x of [3.57, 9.72]) near(hit(x, 2.9, -1).d, -.082)
  for (const x of [4.21, 9.19]) assert.equal(hit(x, 2.9, -1).kind, 9.375)
  // All three head rings project ahead of the glazing and surrounding masonry.
  for (const x of [3.89, 6.7, 9.46]) near(hit(x, x === 6.7 ? 7.24 : 4.95, -1).d, -.18)
  const niche = hit(6.7, 10.17, -1)
  assert.equal(niche.kind, 1)
  near(niche.d, .055)
  near(hit(6.7, 10.44, -1).d, -.18)
  near(hit(6.7, 10.71, -1).d, -.075)
})

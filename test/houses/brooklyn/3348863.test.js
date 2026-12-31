import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseTile, assertTriangleAreas } from '../../../support/house-mesh.js'
import { Ray, Vector3 } from 'three'
import { Batch, features } from '../../../src/tiles.js'
import { studiesFor } from '../../../src/study.js'
import { TILE } from '../../../src/geo.js'
import spec from '../../../surveys/3348863.json' with { type: 'json' }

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
  points.push(new Vector3(u * x + v * z, position[i + 1] + 0.68, v * x - u * z))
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
const top = (x, d) => hit(x, 24, d, true)?.y
function near(actual, expected, eps = 0.006) {
  assert.ok(Math.abs(actual - expected) < eps, `${actual} vs ${expected}`)
}

test('3348863: exact shell selected, no degenerate triangles after packing', () => {
  assert.equal(spec.bin, 3348863)
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})

test('Saint Felix: roof falls to the rear behind a stepped cornice', () => {
  near(top(14, -0.41), 12.14)
  near(top(14, 0.23), 13.288)
  near(top(14, 1), 12.419)
  near(top(14, 10), 11.668)
  near(top(6.54, 2.79), 13.635)
  near(top(11.9, 6.65), 14.194)
  assert.equal(top(4, 11.14), undefined)
})

test('Saint Felix: recessed sash and segmental heads at the north end', () => {
  for (const x of [15.73, 17.6, 19.58, 21.59, 23.51]) {
    const light = hit(x, 4.22, -0.52)
    near(light.d, 0.153)
    assert.equal(light.kind, 9.375)
    assert.equal(hit(x, 7.04, -0.52).kind, 9.375)
  }
  near(hit(23.51, 5.018, -0.52).d, 0.153)
  near(hit(23.93, 5.018, -0.52).d, 0)
})

test('Saint Felix: two distinct canopy depths and the projecting school blade', () => {
  near(top(21.9, -1.53), 3.214)
  near(top(9.47, -0.86), 2.47)
  near(top(21.55, -3), 5.741)
  near(hit(21.85, 2.16, -2).d, -0.015)
  near(hit(23.16, 2.16, -2).d, -1.46)
  near(hit(22.43, 1.41, -2).d, -0.045)
})

test('Saint Felix: three sill guards and the shallow top lights over the theatre', () => {
  near(hit(5.43, 3.15, -0.5).d, -0.118)
  for (const x of [11.56, 15.73]) near(hit(x, 2.83, -0.5).d, -0.118)
  near(hit(5.43, 2.54, -0.5).d, -0.118)
  near(hit(19.58, 4.32, -0.5).d, 0.101)
  near(hit(19.58, 3.85, -0.5).d, 0.134)
  for (const x of [21.59, 23.51]) near(hit(x, 4.5, -0.5).d, 0.101)
  for (const x of [19.58, 21.59, 23.51]) {
    assert.equal(hit(x, 4.7, -0.5).kind, 9.375)
    assert.equal(hit(x, 4.9, -0.5).kind, 0)
  }
})

test('Saint Felix: paired loops by each newel and a clear theatre approach', () => {
  for (const x of [19.58, 20.09, 22.945, 23.395]) {
    near(hit(x, 0.68, -2).d, -1.674)
    near(hit(x - 0.11, 0.4, -2).d, -1.664)
    assert.ok(hit(x, 0.59, -2).d > -1.5)
  }
  for (const x of [19.18, 22.58]) near(hit(x, 1.21, -2).d, -1.728)
  near(hit(20.41, 1.21, -2).d, -1.46)
  for (const x of [20.6, 21.5, 22.4]) assert.ok(hit(x, 1.03, -2).d > -0.1)
})

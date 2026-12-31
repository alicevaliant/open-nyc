import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseTile, assertTriangleAreas } from '../../../support/house-mesh.js'
import { Ray, Vector3 } from 'three'
import { Batch, features } from '../../../src/tiles.js'
import { studiesFor } from '../../../src/study.js'
import { TILE } from '../../../src/geo.js'
import spec from '../../../surveys/3208316.json' with { type: 'json' }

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
const top = (x, d) => hit(x, 55, d, true)?.y
function near(actual, expected, eps = 0.006) {
  assert.ok(Math.abs(actual - expected) < eps, `${actual} vs ${expected}`)
}

test('3208316: exact shell selected, no degenerate triangles after packing', () => {
  assert.ok(index.length / 3 < 12000)
  assert.ok(position.every(Number.isFinite))
  assert.equal(spec.bin, 3208316)
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})

test('East Midwood: recessed transoms, single side lights and triplets under each dome', () => {
  for (const [x, z, w] of [[2.38, 0.14, 0.62], [5.72, 0.14, 0.62], [10.12, 0.52, 1.54],
                           [26.23, 0.52, 1.54], [31.08, 0.35, 0.62], [34.46, 0.35, 0.62]]) {
    for (const y of [5.56, 6.86]) {
      const p = hit(x, y, -8)
      near(p.d, 0.24 - z)
      assert.equal(p.kind, 9.375)
    }
    near(hit(x, 6.47, -8).d, 0.18 - z) // transom rail
    near(hit(x, 7.51, -8).d, -0.35 - z) // hood
    for (const dir of [-1, 1]) {
      near(hit(x + dir * (w + 0.1), 5.56, -8).d, -0.13 - z)
      if (w > 1) {
        near(hit(x + dir * 0.52, 5.56, -8).d, 0.09 - z)
        near(hit(x + dir * 1.04, 5.56, -8).d, 0.24 - z)
      }
    }
  }
})

test('East Midwood: upper roundels give way to glazed half-rounds below the domes', () => {
  for (const x of [2.38, 5.72, 14.645, 18.155, 21.665, 31.08, 34.46]) {
    assert.equal(hit(x, 12.94, -8).kind, 0)
    const centre = hit(x, 15.22, -8)
    assert.equal(centre.kind, 0)
    assert.ok(hit(x + 0.49, 15.22, -8).d < centre.d - 0.02)
  }
  for (const x of [10.12, 26.23]) {
    assert.equal(hit(x, 12.4, -8).kind, 0)
    assert.equal(hit(x, 15.22, -8).kind, 9.375)
  }
})

test('East Midwood: unequal paired domes, shallow cap and low southern return', () => {
  near(top(10.47, 1.87), 24.30)
  near(top(26.19, 1.71), 24.32)
  near(top(26.4, 11), 21.28)
  near(top(5, 12), 18.12)
  near(top(21, 18), 21.51)
  near(top(39, 1), 11.79)
  assert.equal(top(39, 4), undefined)
})

test('East Midwood: paired wings, arched nave lights and elevated terrace', () => {
  for (const [x, d] of [[2.38, 0.04], [10.31, -0.34], [14.645, -0.51], [26.29, -0.34]]) {
    const p = hit(x, 11.53, -8)
    near(p.d, d)
    assert.equal(p.kind, 9.25)
  }
  near(hit(12.81, 11.53, -8).d, -1.73, 0.045)
  near(top(19, -4.6), 3.44)
  near(top(9.52, -3.8), 1.8425)
  near(top(27.08, -3.8), 1.8425)
})

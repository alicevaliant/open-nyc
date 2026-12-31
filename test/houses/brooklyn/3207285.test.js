import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseTile, assertTriangleAreas } from '../../../support/house-mesh.js'
import { Ray, Vector3 } from 'three'
import { Batch, features } from '../../../src/tiles.js'
import { studiesFor } from '../../../src/study.js'
import { TILE } from '../../../src/geo.js'
import spec from '../../../surveys/3207285.json' with { type: 'json' }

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

test('3207285: exact shell selected, no degenerate triangles after packing', () => {
  assert.equal(spec.bin, 3207285)
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})

test('Van Nuyse: two skew ridges, flared eaves and the raised south stack', () => {
  near(top(3, -1.42), 4.78, 0.015)
  near(top(3, 4.54), 9.16, 0.015)
  near(top(3, 8.22), 5.91, 0.015)
  near(top(-3, 5.38), 6.79, 0.015)
  near(top(0.31, 4.31), 10.45)
  near(top(-3, 0), 0.022)
  near(top(-3, -4.34), -0.659)
  assert.equal(top(-3, -6.2), undefined)
})

test('Van Nuyse: shutter relief, attic lights and screened entry', () => {
  for (const [x, y, kind] of [[1.81, 2, 9.25], [4.19, 2, 9.25], [2.54, 4, 9.375], [6.46, 4.04, 9.375]]) {
    const glass = hit(x, y, -3)
    near(glass.d, -0.255)
    assert.equal(glass.kind, kind)
  }
  near(hit(1.17, 2.02, -3).d, -0.424)
  near(hit(7.26, 2.39, -3).d, -0.17)
  near(hit(7.26, 2.99, -3).d, -0.17)
  assert.equal(hit(7.26, 2.99, -3).kind, 9.375)
})

test('Van Nuyse: six-light upper sashes stand forward of curtained lower panes', () => {
  for (const [center, third] of [[1.826, 0.233], [4.1875, 0.225]]) {
    for (const x of [center - third, center, center + third]) {
      for (const y of [2.6, 2.91]) near(hit(x, y, -3).d, -0.289)
      near(hit(x, 2.75, -3).d, -0.309)
    }
    for (const x of [center - third / 2, center + third / 2]) {
      near(hit(x, 2.6, -3).d, -0.313)
      near(hit(x, 2, -3).d, -0.255)
    }
  }
})

test('Van Nuyse: three inset fields per shutter and a divided lower screen', () => {
  for (const x of [1.18, 2.47, 3.55, 4.82]) {
    for (const y of [2, 2.58, 3]) near(hit(x, y, -3).d, -0.424)
    for (const y of [2.26, 2.84]) near(hit(x, y, -3).d, -0.454)
  }
  near(hit(7.32, 1.4, -3).d, -0.324)
  near(hit(7.25, 2.3, -3).d, -0.194) // rim of the panel behind the screen
  for (const x of [7.14, 7.5]) {
    for (const y of [1.4, 1.73]) near(hit(x, y, -3).d, -0.17)
    for (const y of [1.65, 1.81]) near(hit(x, y, -3).d, -0.327)
  }
})

test('Van Nuyse: gutter follows the skew eave, leaders turn in under it', () => {
  for (const x of [0.074, 8.529]) {
    near(hit(x, 4.49, -3).d, -(2.16 - 0.04 * x))
    const diagonal = hit(x, 4.08, -3).d
    assert.ok(diagonal < -1 && diagonal > -1.45)
    near(hit(x, 3.9, -3).d, -0.436)
  }
})

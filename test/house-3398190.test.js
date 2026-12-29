import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import { TILE } from '../src/geo.js'
import spec from '../surveys/3398190.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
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

test('3398190: exact shell selected, no degenerate triangles after packing', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.equal(spec.bin, 3398190)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})

test('Conover: paired ramp walls, stair flight and three recessed blue leaves', () => {
  near(top(5, -3.72), 1.15)
  near(top(5, -2.45), 1.735)
  for (let i = 1; i <= 7; i++) near(top(9.67, -4.035 + i * 0.31), i * 1.475 / 8)
  near(top(9.67, -1), 1.475)
  for (const x of [9.57, 10.53, 11.48]) {
    const pane = hit(x, 2.78, -0.2)
    near(pane.d, 0.325)
    assert.equal(pane.kind, 9.375)
  }
  near(hit(8.8, 2.79, -0.2).d, 0)
})

test('Conover: low vestibule, rounded raised rim and two setbacks before the high roof', () => {
  near(top(2, 8), 4.85)
  near(top(4.4, 6.84), 18.23)
  near(top(6.8, 6.84), 17.17)
  near(top(24, 1.9), 11.6)
  near(top(24, 5), 14.47)
  near(top(24, 10), 18.72)
  near(top(20, 15), 20.33)
  assert.equal(top(4, 16), undefined)
})

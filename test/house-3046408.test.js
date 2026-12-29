import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import { TILE } from '../src/geo.js'
import spec from '../surveys/3046408.json' with { type: 'json' }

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

test('3046408: exact shell selected, no degenerate triangles after packing', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.equal(spec.bin, 3046408)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})

test('Macon: both steep sides of the high crown, narrow wing and lower rear deck', () => {
  near(top(14, 1.85), 10.565)
  near(top(14, 6.8), 12.26)
  near(top(14, 11.9), 10.265)
  near(top(12.5, 9.5), 12.995)
  near(top(21.45, 17), 11.77)
  near(top(24, 17), 8.81)
  near(top(-2, 7.08), 11.93)
  near(top(5, 18.7), 8.04)
  assert.equal(top(5, 22), undefined)
})

test('Lewis Avenue: five groups of deep lights behind the ornamented central surround', () => {
  for (const x of [3.01, 4.83, 9.4, 11.57, 13.58, 15.67, 20.12, 21.75]) {
    const pane = hit(x, 5.51, -1.78)
    near(pane.d, 0.163)
    assert.equal(pane.kind, 9.375)
  }
  for (const x of [6.61, 18.36]) near(hit(x, 5.51, -1.78).d, 0)
  near(hit(12.64, 4.552, -1).d, -0.723)
  near(hit(12.09, 2.01, -1).d, 0.182)
  near(top(9.71, -1.3), 3.27)
  near(top(15.57, -1.3), 3.27)
  for (let i = 1; i <= 4; i++) near(hit(12.5, 2, -2.15 + i * 0.349, true).y, i * 0.164)
})

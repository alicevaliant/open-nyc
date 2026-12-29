import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import { TILE } from '../src/geo.js'
import spec from '../surveys/1009582.json' with { type: 'json' }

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
const [[x0, z0], , , , , B, C] = spec.ring
const x1 = x0 + B[1] - C[1], z1 = z0 + C[0] - B[0]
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
const top = (x, d) => hit(x, 80, d, true)?.y
function near(actual, expected, eps = 0.006) {
  assert.ok(Math.abs(actual - expected) < eps, `${actual} vs ${expected}`)
}

test('1009582: exact shell selected, no degenerate triangles after packing', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.equal(spec.bin, 1009582)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})

test('Fifth Avenue: high octagonal tips, open battlements, double belfry lights and transomed lower arch', () => {
  near(top(6.51, -2.82), 48)
  near(top(10.4, 1), 38.76)
  for (const x of [8.23, 12.32]) near(hit(x, 32.035, -5).d, -2.56)
  near(hit(10.13, 22.14, -5).d, -2.61)
  near(hit(10.28, 22.14, -5).d, -2.56)
  near(hit(10.13, 29.87, -5).d, -2.82)
  near(hit(3.02, 7.52, -5).d, 0.52)
})

test('First Presbyterian: nave slopes, crossing range and low back', () => {
  near(top(10.45, 13), 18.96)
  near(top(7.45, 13), 16.875)
  near(top(18.45, 13), 13.4)
  near(top(-10, 29.38), 16.82)
  near(top(10, 46.32), 9.13)
  assert.equal(top(-8, 18.1), undefined)
})

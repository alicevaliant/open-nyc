import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import { TILE } from '../src/geo.js'
import spec from '../surveys/3207285.json' with { type: 'json' }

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

test('3207285: exact shell selected, no degenerate triangles after packing', () => {
  assert.equal(spec.bin, 3207285)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `triangle ${i / 3}`)
  }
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

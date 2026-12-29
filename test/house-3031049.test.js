import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import { TILE } from '../src/geo.js'
import spec from '../surveys/3031049.json' with { type: 'json' }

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
const top = (x, d) => hit(x, 80, d, true)?.y
function near(actual, expected, eps = 0.006) {
  assert.ok(Math.abs(actual - expected) < eps, `${actual} vs ${expected}`)
}

test('3031049: exact shell selected, no degenerate triangles after packing', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.equal(spec.bin, 3031049)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})

test('Museum: two curved roofs, much lower middle and matching end blocks', () => {
  near(top(3, 2), 9.3, 0.13)
  near(top(50, 5), 12.58, 0.04)
  near(top(4, 44), 12.42, 0.05)
  near(top(38, 36), 4.6)
  near(top(66, 18), 9.72)
  near(top(20, 68), 9.66)
  assert.equal(top(69, 37), undefined)
})

test('Brooklyn Avenue: signed projecting wall, recessed glass, planter and round lights', () => {
  near(hit(25, 2.41, -5).d, -0.36)
  near(hit(22.18, 2.41, -5).d, -0.42)
  near(hit(44.07, 2.37, -5).d, 2.37)
  near(hit(33.1, 0.46, -5).d, 1.34)
  for (const [x, y] of [[21.585, 5.578], [30.401, 6.211], [33.362, 6.24], [43.812, 5.968]]) {
    assert.equal(hit(x + 0.04, y + 0.05, -5).kind, 9.375)
    assert.equal(hit(x + 0.37, y + 0.05, -5).kind, 0)
  }
})

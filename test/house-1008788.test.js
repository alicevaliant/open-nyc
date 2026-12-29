import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import { TILE } from '../src/geo.js'
import spec from '../surveys/1008788.json' with { type: 'json' }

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
function hit(x, y, d, roof = false, side = false) {
  const ray = new Ray(new Vector3(x, y, d), roof ? new Vector3(0, -1, 0) : side ? new Vector3(-1, 0, 0) : new Vector3(0, 0, 1))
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

test('1008788: exact shell selected, no degenerate triangles after packing', () => {
  assert.ok(index.length / 3 < 12000)
  assert.ok(position.every(Number.isFinite))
  assert.equal(spec.bin, 1008788)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})

test('Foundation Building: clock, equipment, pitched west roof and recessed north end', () => {
  near(top(3, 5), 41.91)
  near(top(12, 3), 37.94)
  near(top(12, 9), 40.31)
  near(top(19, 30), 38.21)
  near(top(4, 15), 30.239)
  near(top(-2, 32), 31.026)
  near(top(-4, 42), 29.606)
  assert.equal(top(20, 58), undefined)
  near(top(13, -2.9), 10.14)
})

test('Foundation Building: clock relief, tall divided bays, blind central attic and arcade', () => {
  near(hit(12.86, 35.63, -5).d, -1.24)
  near(hit(12.86, 29.88, -5).d, -0.82)
  for (const [x,y,d] of [[22.8,16.44,-0.64],[15.72,15.52,-0.82],[22.66,29.94,-0.64]]) {
    const p=hit(x,y,-5)
    near(p.d,d)
    assert.equal(p.kind,9.25)
  }
  near(hit(6.91, 2.5, -6).d, -3.58)
  near(hit(8.88, 2.5, -6).d, -0.78)
})

test('Cooper Square: the last seven bays have a second row of high windows', () => {
  const kind = (d, y) => hit(32, y, d, false, true).kind
  assert.equal(kind(2.84, 28.92), 9.25)
  assert.equal(kind(2.84, 26.80), 0)
  assert.equal(kind(20.68, 26.80), 9.25)
  assert.equal(kind(20.68, 30.67), 9.25)
})

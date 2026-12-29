import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import { draw } from '../src/house-3104423.js'
import spec from '../surveys/3104423.json' with { type: 'json' }

test('only the matched building part selects the 3104423 reconstruction', () => {
  const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
  const tile = decode(gunzipSync(readFileSync(file)))
  const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
  const study = studiesFor(spec.tile.join(','))
  const matches = feature.loadGeometry().filter((ring) => study(feature, [ring], 3104423))
  assert.equal(matches.length, 1)
  assert.equal(study(feature, matches, 3104423 + 1), undefined)
  assert.equal(study(feature, [[...matches[0]].reverse()], 3104423), undefined)
})

const batch = new Batch()
draw(batch, spec)
const { position, index, detail } = batch.pack()
const [[x0, z0], [x1, z1]] = spec.ring, n = Math.hypot(x1 - x0, z1 - z0)
const u = (x1 - x0) / n, v = (z1 - z0) / n, points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - x0 * TILE / 4096, z = position[i + 2] - z0 * TILE / 4096
  points.push(new Vector3(u * x + v * z, position[i + 1] + 0.68, v * x - u * z))
}
function hit(x, y, d, up = false) {
  const ray = new Ray(new Vector3(x, y, d), up ? new Vector3(0, -1, 0) : new Vector3(0, 0, 1))
  const p = new Vector3()
  let best
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, p)) continue
    const distance = ray.origin.distanceTo(p)
    if (!best || distance < best.distance) best = { y: p.y, d: p.z, kind: detail[3 * a + 2], distance }
  }
  return best
}
const top = (x, d) => hit(x, 30, d, true)?.y
function near(value, expected) {
  assert.ok(Math.abs(value - expected) < 0.005, `${value} vs ${expected}`)
}

test('a shallow canopy precedes the steep roof, cross gable, counterpitch and long rear fall', () => {
  near(top(1, 1), 6.923)
  near(top(1, 3), 7.966)
  near(top(2.92, 2.7), 8.71)
  near(top(1, 3.75), 8.708)
  near(top(1, 4.5), 8.158)
  near(top(-1, 18), 7.771)
  assert.equal(top(-1, 12), undefined)
})

test('glazing sits behind the triple sash and grille, with an open balcony above', () => {
  for (const x of [1.06, 1.91, 2.79]) {
    const p = hit(x, 2.41, -3)
    near(p.d, 0.107)
    assert.equal(p.kind, 9.375)
  }
  near(hit(4.75, 2.33, -3).d, 0.123)
  near(hit(3.47, 3.13, -3).d, -0.04)
  for (const x of [2.34, 3.1, 3.87]) near(hit(x, 5.82, -3).d, 2.257)
  near(hit(3.15, 5.21, -3).d, -0.049)
})

test('walk-up stops short of the sidewalk; brick posts carry separate finials', () => {
  near(top(4.4, -0.54), 1.47)
  near(top(4.4, -1.25), 0.924)
  near(top(4.4, -2.15), 0.196)
  near(top(3.57, -2.417), 1.984)
  near(top(5.67, -2.417), 1.984)
  for (const p of points) assert.ok(p.z > -2.65 && p.z < 20 && p.y < 8.72)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})

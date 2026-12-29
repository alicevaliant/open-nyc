import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import { draw } from '../src/house-1024715.js'
import spec from '../surveys/1024715.json' with { type: 'json' }

test('only the matched building part selects the 1024715 reconstruction', () => {
  const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
  const tile = decode(gunzipSync(readFileSync(file)))
  const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
  const study = studiesFor(spec.tile.join(','))
  const matches = feature.loadGeometry().filter((ring) => study(feature, [ring], 1024715))
  assert.equal(matches.length, 1)
  assert.equal(study(feature, matches, 1024715 + 1), undefined)
  assert.equal(study(feature, [[...matches[0]].reverse()], 1024715), undefined)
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

test('packed geometry stays finite, nondegenerate and within the individual mesh budget', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length / 3 < 12000)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})

test('three pairs of bronze-framed doors, projecting metal deck, separate low canopy', () => {
  for (const x of [3.5, 4.44, 5.3, 6.21, 7.02, 7.84]) {
    const glass = hit(x, 1.7, -5)
    assert.equal(glass.kind, 9.375)
    near(glass.d, -0.119)
  }
  for (const x of [3, 4.9, 6.63, 8.38]) near(hit(x, 2.2, -5).d, -0.23)
  near(hit(6, 3.5, -5).d, -3.78)
  near(hit(6, 6.32, -5).d, -1.69)
  for (const x of [5.59, 9.24]) near(hit(x, 8.55, -5).d, -1.675)
  near(top(5.2, -3.1), 3.91)
  near(top(5.2, -1.4), 9.108)
  assert.equal(top(5.2, -4), undefined)
})

test('laser section from low hall to stepped western roof and high monitor', () => {
  near(top(1, 14), 12.39)
  near(top(8, 14), 13.9)
  near(top(21, 1.8), 18.61)
  near(top(21, 7), 20.76)
  near(top(21, 15), 23)
  near(top(21, 23), 20.76)
  assert.equal(top(10, 31), undefined)
})

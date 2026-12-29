import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import { draw } from '../src/house-3055034.js'
import spec from '../surveys/3055034.json' with { type: 'json' }

test('only the matched building part selects the 3055034 reconstruction', () => {
  const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
  const tile = decode(gunzipSync(readFileSync(file)))
  const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
  const study = studiesFor(spec.tile.join(','))
  const matches = feature.loadGeometry().filter((ring) => study(feature, [ring], 3055034))
  assert.equal(matches.length, 1)
  assert.equal(study(feature, matches, 3055034 + 1), undefined)
  assert.equal(study(feature, [[...matches[0]].reverse()], 3055034), undefined)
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
const top = (x, d) => hit(x, 70, d, true)?.y
function near(value, expected) {
  assert.ok(Math.abs(value - expected) < 0.005, `${value} vs ${expected}`)
}

test('Clinton Avenue sash recesses and the boarded arch between roundels', () => {
  for (const [x, y] of [[2.9, 1.55], [7.1, 1.65], [3.5, 6.04], [5.19, 6.06], [6.67, 6.19],
    [1.63, 9.61], [5.01, 9.59], [8.17, 9.66]]) near(hit(x, y, -1).d, 0.21)
  for (const x of [3.08, 7.14]) near(hit(x, 3.69, -1).d, -0.066)
  for (const x of [4.329, 6.045]) assert.ok(hit(x, 6.7, -1).d < -0.25)
  near(hit(5.08, 3.6, -1).d, -0.034)
  near(hit(5.085, 4.175, -1).d, -0.234)
})

test('cross hip, three stacks, two low wings and the mapped southern bow', () => {
  near(top(5.11, 10), 15.15)
  near(top(5.1, 7.1), 17.66)
  near(top(5.1, 15.2), 17.73)
  near(top(3, 30.5), 15.51)
  near(top(-3.8, 4.2), 8.42)
  near(top(-4.2, 20.9), 8.03)
  assert.ok(top(12.46, 11.4) > 11.91)
  assert.equal(top(12.46, 4), undefined)
  assert.equal(top(-3.6, 27), undefined)
  near(top(5, -6.12), 0)
  near(top(5, -8.03), -0.685)
  assert.equal(top(5, -10), undefined)
  assert.ok(points.every((v) => v.z > -9.83))
})

test('bounded, finite mesh with no collapsed triangles', () => {
  assert.ok(index.length <= 12000 * 3)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})

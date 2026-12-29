import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import { draw } from '../src/house-3057384.js'
import spec from '../surveys/3057384.json' with { type: 'json' }

test('only the matched building part selects the 3057384 reconstruction', () => {
  const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
  const tile = decode(gunzipSync(readFileSync(file)))
  const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
  const study = studiesFor(spec.tile.join(','))
  const matches = feature.loadGeometry().filter((ring) => study(feature, [ring], 3057384))
  assert.equal(matches.length, 1)
  assert.equal(study(feature, matches, 3057384 + 1), undefined)
  assert.equal(study(feature, [[...matches[0]].reverse()], 3057384), undefined)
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

test('Franklin Avenue: three short triplets, two tall ones and a recessed double door', () => {
  for (const x of [5, 11.35, 17.56]) {
    for (const i of [-1, 0, 1]) {
      near(hit(x + i, 8.13, -3).d, 0.23)
      assert.equal(hit(x + i, 8.13, -3).kind, 9.375)
      if (x !== 11.35) near(hit(x + i, 3.06, -3).d, 0.23)
    }
    near(hit(x + 0.5, 8.13, -3).d, -0.11)
  }
  for (const x of [10.9, 11.8]) near(hit(x, 3, -3).d, 0.236)
  near(top(10.7, -1.3), 1.03)
  near(top(10.7, -3.52), 0.38625)
  assert.equal(top(11, -5.3), undefined)
})

test('Bedford main hip breaks to a low ridge, notch and two rear levels', () => {
  assert.ok(index.length <= 36000 && position.every(Number.isFinite))
  near(top(8, 2.125), 12.75)
  near(top(10, 7.1), 14.76)
  near(top(7, 12.05), 12.75)
  near(top(11, 13), 7.39)
  near(top(11, 22), 7.39)
  near(top(17, 16), 10.43)
  near(top(20, 24), 4.64)
})

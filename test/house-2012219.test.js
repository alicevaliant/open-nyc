import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import { TILE } from '../src/geo.js'
import spec from '../surveys/2012219.json' with { type: 'json' }

const batch = new Batch()
const tile = decode(gunzipSync(readFileSync(new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url))))
const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
const fit = studiesFor(spec.tile.join(','))
const matches = feature.loadGeometry().filter((r) => fit(feature, [r], spec.bin))
assert.equal(matches.length, 1)
fit(feature, matches, spec.bin)(batch)
const { position, index, detail } = batch.pack()
const [[x0, z0], [x1, z1]] = spec.ring
const length = Math.hypot(x1 - x0, z1 - z0), u = (x1 - x0) / length, v = (z1 - z0) / length
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - (x0 * TILE) / 4096, z = position[i + 2] - (z0 * TILE) / 4096
  points.push(new Vector3(x * u + z * v, position[i + 1] + 0.68, x * v - z * u))
}
function hit(x, y, d = -4, down = false) {
  const ray = new Ray(new Vector3(x, y, d), down ? new Vector3(0, -1, 0) : new Vector3(0, 0, 1))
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
function near(value, expected, epsilon = 0.005) {
  assert.ok(Math.abs(value - expected) < epsilon, `${value} vs ${expected}`)
}

test('2012219 uses one exact polygon and does not transfer to an edited ring', () => {
  assert.equal(spec.bin, 2012219)
  assert.ok(index.length / 3 < 12000)
  const ring = matches[0]
  ring[1].x++
  assert.equal(fit(feature, [ring], spec.bin), undefined)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})

test('Mount Carmel has a ridge between low sloping aisles, unequal crowns and a stepped annex', () => {
  near(top(10.55 - .01837 * 20, 20), 21.715)
  near(top(2.76, 2.88), 25.26)
  near(top(18.455, 2.88), 26.45)
  near(top(-3, 34), 6.79)
  near(top(-3, 40), 10.89)
  assert.equal(top(-3, 17), undefined)
})
test('three entrance leaves and the five gallery arches sit behind the towers', () => {
  for (const x of [7.31, 10.61, 13.91]) near(hit(x + .47, 1.5).d, .68)
  for (let i = -2; i <= 2; i++) assert.equal(hit(10.61 + 1.77 * i, 8.53).kind, 9.375)
  near(hit(2.76, 13).d, -.211)
  near(hit(10.61, 12.68).d, 1.006)
})

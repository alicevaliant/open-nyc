import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import { TILE } from '../src/geo.js'
import spec from '../surveys/1017089.json' with { type: 'json' }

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
const top = (x, d) => hit(x, 95, d, true)?.y
function near(value, expected, epsilon = 0.005) {
  assert.ok(Math.abs(value - expected) < epsilon, `${value} vs ${expected}`)
}

test('1017089 uses one exact polygon and does not transfer to an edited ring', () => {
  assert.equal(spec.bin, 1017089)
  assert.ok(index.length / 3 < 12000)
  const ring = matches[0]
  ring[1].x++
  assert.equal(fit(feature, [ring], spec.bin), undefined)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})

test('34th base, paired sashes, relief and main roof survive packing', () => {
  near(top(25,9), 73.55)
  const axis = length * TILE / 4096 / 18
  assert.equal(hit(17 * axis, 6).kind, 9.375)
  assert.equal(hit(17.5 * axis, 15).kind, 9.375)
  near(hit(17.5 * axis, 17.22).d, -.3)
  near(hit(17 * axis + .12, 26).d, -.21)
  near(hit(43,61.4).d, -.52)
  assert.equal(studiesFor('4824,6158')?.(feature, matches, spec.bin), undefined)
})

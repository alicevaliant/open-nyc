import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import { TILE } from '../src/geo.js'
import spec from '../surveys/2042960.json' with { type: 'json' }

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
const top = (x, d) => hit(x, 60, d, true)?.y
function near(value, expected, epsilon = 0.005) {
  assert.ok(Math.abs(value - expected) < epsilon, `${value} vs ${expected}`)
}

test('2042960 uses one exact polygon and does not transfer to an edited ring', () => {
  assert.equal(spec.bin, 2042960)
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  const ring = matches[0]
  ring[1].x++
  assert.equal(fit(feature, [ring], spec.bin), undefined)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})

test('the Unionport gable, projecting bell tower and low rear annex have independent roof profiles', () => {
  near(top(10.14, 10), 19.03)
  near(top(5.3, 10), 15.885)
  near(top(10.22, 0), 20.89)
  near(top(18.23, -2.62), 29.43)
  near(top(16.22, -2.62), 26.274, 0.05)
  near(top(-2, 24.7), 5.67)
  near(top(-4, 24.7), 4.84)
  assert.equal(top(-3, 12), undefined)
})

test('the porch stands clear of the doors and the tower has three separate high lights', () => {
  for (const x of [7.6, 10, 12.4]) {
    near(hit(x + 0.22, 2.5).d, -0.116)
    near(top(x, -2.12), 5.62)
    near(top(x, -3.47), 0.34)
  }
  for (let i = -2; i <= 2; i++) assert.equal(hit(10 + i * 0.98, 7.2).kind, 9.375)
  for (const x of [17.1, 18.23, 19.36]) near(hit(x, 22.7, -8).d, -5.238)
  near(hit(18.795, 22.7, -8).d, -5.36)
})

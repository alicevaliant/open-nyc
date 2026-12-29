import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import { TILE } from '../src/geo.js'
import spec from '../surveys/2018252.json' with { type: 'json' }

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
const top = (x, d) => hit(x, 20, d, true)?.y
function near(value, expected, epsilon = 0.005) {
  assert.ok(Math.abs(value - expected) < epsilon, `${value} vs ${expected}`)
}

test('2018252 uses one exact polygon and does not transfer to an edited ring', () => {
  assert.equal(spec.bin, 2018252)
  const ring = matches[0]
  ring[1].x++
  assert.equal(fit(feature, [ring], spec.bin), undefined)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})

test('Bainbridge has five smaller upper lights above the four flanking the portico', () => {
  for (const x of [2.17, 4.77, 7.24, 10.01, 12.55]) {
    const pane = hit(x, 4.63)
    near(pane.d, 0.121)
    assert.equal(pane.kind, 9.375)
    near(hit(x + 0.494, 4.64).d, -0.107, 0.013)
  }
  for (const x of [2.18, 4.69, 9.91, 12.48]) assert.equal(hit(x, 2.12).kind, 9.25)
  near(hit(7.1, 1.31).d, 0.083)
  near(hit(7.675, 2.24).d, 0.092)
  near(hit(5.95, 1.92).d, -1.607)
  near(top(7.1, -2.54), 0.181)
  near(top(7.1, -1.72), 4.074)
  assert.equal(top(7.1, -2.8), undefined)
})

test('the measured ridge lies between two lower pitches and two higher end stacks', () => {
  near(top(7.1, 2), 7.288, 0.045)
  near(top(7.1, 5.336), 9.474, 0.012)
  near(top(7.1, 8.1), 7.728, 0.035)
  near(top(1.24, 5.2), 10.434)
  near(top(13.61, 4.9), 10.569)
})

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { classifyRings } from '@mapbox/vector-tile'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1001241.json' with { type: 'json' }

const tile = decode(gunzipSync(readFileSync(new URL('../public/harbor/14-4823-6160.gz', import.meta.url))))
const match = studiesFor(spec.tile.join(','))
const batch = new Batch()
let count = 0
for (const feature of features(tile.building)) {
  if (![2779047502, 2761824102, 2761824122, 2761824052, 2761824032, 2761824072].includes(feature.id)) continue
  for (const rings of classifyRings(feature.loadGeometry())) {
    const draw = match(feature, rings, spec.bin)
    if (!draw) continue
    assert.equal(feature.id, spec.feature)
    assert.equal(match(feature, rings, spec.bin + 1), undefined)
    draw(batch)
    count++
  }
}
assert.equal(count, 1)
const { position, detail, index } = batch.pack()
const [[x0, z0], [x1, z1]] = spec.ring
const width = Math.hypot(x1 - x0, z1 - z0), u = (x1 - x0) / width, v = (z1 - z0) / width
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - x0 * TILE / 4096, z = position[i + 2] - z0 * TILE / 4096
  points.push(new Vector3(u * x + v * z, position[i + 1] + 0.68, v * x - u * z))
}
function hit(x, y, d, down = false) {
  const ray = new Ray(new Vector3(x, y, d), down ? new Vector3(0, -1, 0) : new Vector3(0, 0, 1))
  const p = new Vector3()
  let best
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, p)) continue
    const distance = ray.origin.distanceTo(p)
    if (!best || distance < best.distance) best = { height: p.y, out: -p.z, kind: detail[3 * a + 2], distance }
  }
  return best
}
function close(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 0.01, `${actual} vs ${expected}`)
}

test('1001241: single part with finite relief within the packed mesh budget', () => {
  assert.ok(position.every(Number.isFinite))
  assert.ok(index.length > 0 && index.length <= 12000 * 3)
  for (let i = 0; i < index.length; i += 3) {
    const area = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]]).getArea()
    assert.ok(area > 1e-9, `triangle ${i / 3}`)
  }
})

test('Broadway: paired lights across five groups, central recess and extra outer floor', () => {
  for (const x of [2.67, 4.42, 8.12, 9.83, 13.22, 14.87, 18.03, 19.74, 23.54, 25.23]) {
    assert.ok(hit(x, 55.95, -3).kind > 9.125)
    assert.ok(hit(x, 79.75, -3).kind > 9.125)
  }
  close(hit(13.22, 55.95, -3).out, -0.385)
  close(hit(2.67, 55.95, -3).out, 0.065)
  assert.ok(hit(23.54, 84.55, -3).kind > 9.125)
  close(hit(13.22, 84.55, -3).out, -1)
  const lower = hit(13.22, 2, -3)
  assert.ok(lower.kind > 1 && lower.kind < 2)
  close(lower.out, 0)
})

test('Broadway: first shoulders and only the support up to the generated upper part', () => {
  close(hit(4, 100, 0.7, true).height, 87.31)
  close(hit(14, 100, 0.7, true).height, 83.75)
  close(hit(14, 100, 12, true).height, 87.68)
  close(Math.max(...points.map(p => p.y)), 87.68)
})

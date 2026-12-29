import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { draw } from '../src/house-4208869.js'
import spec from '../surveys/4208869.json' with { type: 'json' }

import { studiesFor } from '../src/study.js'
import { classifyRings } from '@mapbox/vector-tile'

test('89-31 161st Street: exact tile part only', () => {
  const url = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
  const tile = decode(gunzipSync(readFileSync(url)))
  const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
  const match = studiesFor(spec.tile.join(','))
  const parts = classifyRings(feature.loadGeometry())
  assert.equal(parts.filter((part) => match(feature, part, spec.bin)).length, 1)
  assert.equal(parts.filter((part) => match(feature, part, 0)).length, 0)
})

const batch = new Batch()
draw(batch, spec)
const { position, index, detail } = batch.pack()
const a = spec.ring[0], b = spec.ring[1], dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz)
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
  points.push(new Vector3((dx * x + dz * z) / len, position[i + 1] + 0.68, (dz * x - dx * z) / len))
}

test('bounded mesh with no collapsed triangles after packing', () => {
  assert.ok(index.length > 0 && index.length <= 12000 * 3)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})

function hit(x, y, d, dx = 0, dy = 0, dd = 1) {
  const ray = new Ray(new Vector3(x, y, d), new Vector3(dx, dy, dd))
  const p = new Vector3()
  let best
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, p)) continue
    const distance = ray.origin.distanceTo(p)
    if (!best || best.distance > distance) best = { y: p.y, d: p.z, kind: detail[3 * a + 2], distance }
  }
  return best
}
function near(value, expected, epsilon = 0.005) {
  assert.ok(Math.abs(value - expected) < epsilon, `${value} vs ${expected}`)
}
const top = (x, d) => hit(x, 100, d, 0, -1, 0)?.y

test('161st Street: laser roof steps from the two street shoulders down to the rear', () => {
  near(top(2, 1), 25.02)
  near(top(18, 1), 25.02)
  near(top(6.5, 1), 31.51)
  near(top(10.64, 1), 37.17)
  near(top(4, 6), 35.98)
  near(top(11, 17), 46.29)
  near(top(15, 27), 25.02)
  near(top(15, 29), 15.23)
  near(top(15, 31), 6.05)
  assert.equal(top(1, 16), undefined)
})

test('eight regular axes, three raised windows, recessed top pairs and glazed entry', () => {
  for (const x of [2.08, 4.29, 7.58, 9.62, 11.66, 13.7, 16.99, 19.2]) {
    for (const y of [10, 13, 16.25, 19.52, 22.78]) assert.ok(hit(x, y, -2).kind > 9.125)
  }
  for (const x of [8.38, 10.64, 12.9]) assert.ok(hit(x, 29.4, -2).kind > 9.125)
  for (const x of [16.52, 17.58, 18.9, 19.96]) near(hit(x, 32.19, -2).d, 2.465)
  assert.ok(hit(10.17, 1.5, -1).kind > 9.125)
})

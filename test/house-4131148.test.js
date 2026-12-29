import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { draw } from '../src/house-4131148.js'
import spec from '../surveys/4131148.json' with { type: 'json' }

import { studiesFor } from '../src/study.js'
import { classifyRings } from '@mapbox/vector-tile'

test('Bay Terrace Library: exact tile part only', () => {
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
const a = spec.ring[0], b = spec.ring[5], dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz)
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
const top = (x, d) => hit(x, 50, d, 0, -1, 0)?.y

test('Bay Terrace: southwest well with raised core and one low main roof', () => {
  near(top(0.9, 3.7), 4.06)
  near(top(2.9, 1.24), 5.345)
  near(top(14.5, 3.72), 5.05)
  near(top(26.8, 16.9), 5.05)
  near(top(17.42, -0.84), 5.374)
})

test('narrow lights, turned-down ribbon and recessed entrance behind the Bell pier', () => {
  for (const x of [8.33, 9.81, 11.16, 12.56, 13.92, 29.13]) {
    const pane = hit(x, 2.4, -0.1)
    near(pane.d, 0.153)
    assert.ok(pane.kind > 9.125)
  }
  near(hit(25.87, 2.89, -0.12).d, 0, 0.012)
  near(hit(25.87, 3.74, -0.12).d, 0.153)
  const entry = hit(35, 2.69, 8, -1, 0, 0)
  near(entry.distance, 8.02, 0.02)
  assert.ok(entry.kind > 9.125)
  near(hit(35, 2.7, 0.43, -1, 0, 0).distance, 4.62, 0.02)
})

test('stair treads climb to the canopy with the approach left clear', () => {
  for (let i = 0; i < 6; i++) near(hit(17.5, 3, -1.177 - i * 0.305, 0, -1, 0).y, 0.9 - i * 0.15)
  assert.equal(top(17.5, -3.1), undefined)
  near(hit(17.5, 3, -0.78, 0, -1, 0).y, 1.05)
})

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { draw } from '../src/house-4003522.js'
import spec from '../surveys/4003522.json' with { type: 'json' }

import { studiesFor } from '../src/study.js'
import { classifyRings } from '@mapbox/vector-tile'

test('Thomson Avenue matches just the surveyed six-sided factory', () => {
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
const [a, b] = spec.ring, dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz)
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
  points.push(new Vector3((dx * x + dz * z) / len, position[i + 1] + 0.68, (dz * x - dx * z) / len))
}

test('bounded mesh with no collapsed triangles after packing', () => {
  assert.ok(index.length < 7000 * 3)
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

test('loading dock, shutter, high ribbons, outward piers and low ironwork', () => {
  near(hit(4, 3.2, -2).d, 4.9)
  near(hit(13, 3.2, -2).d, 0.251)
  near(hit(9.15, 8.63, -2).d, -0.022)
  for (let i = 0; i < 6; i++) {
    const x = (i + 0.5) * len * TILE / 4096 / 6
    const p = hit(x, 9.8, -1)
    near(p.d, 0.351)
    assert.equal(p.kind, 9.375)
    if (i >= 2) near(hit(x, 5.22, -1).d, 0.351)
  }
  near(hit(20.51, 0.94, -2).d, -1.04)
  near(hit(24.02, 0.48, -2).d, -1.04)
})

test('depressed west roof and high east core in the correct half of the notched plan', () => {
  near(top(5.5, 0.16), 15.02)
  near(top(4, 10), 13.046)
  near(top(4, 30), 10.046)
  near(top(4, 35), 13.86)
  near(top(24, 26), 17.23)
  near(top(52, 4), 17.08)
  near(top(52, 18), 22.87)
  near(top(25, 65), 16.81)
  assert.equal(top(35, 63), undefined)
  assert.equal(top(5, 66), undefined)
})

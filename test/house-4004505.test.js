import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { draw } from '../src/house-4004505.js'
import spec from '../surveys/4004505.json' with { type: 'json' }

import { studiesFor } from '../src/study.js'
import { classifyRings } from '@mapbox/vector-tile'

test('29th Street matches just the six-sided firehouse', () => {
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
  assert.ok(index.length < 12000 * 3)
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

test('29th Street: five high sash openings, one inset door with four separate lights', () => {
  for (let i = 0; i < 5; i++) {
    const x = 2.44 + 1.405 * i, glass = hit(x, 7.22, -1)
    assert.ok(glass.kind > 9.125)
    near(glass.d, 0.215)
    near(hit(x, 5.42, -1).d, -0.085)
    near(hit(x - 0.53, 7.22, -1).d, 0, 0.01) // Include the 8 mm mortar relief.
  }
  near(hit(8.01, 5.81, -1).d, -0.236)
  for (const x of [3.2, 4.18, 6.13, 7.11]) assert.equal(hit(x, 1.5, -1).kind, 9.25)
  near(hit(5.28, 1.5, -1).d, 0.395)
  near(hit(2.4, 2.5, -1).d, -0.368)
})

test('stepped stone crown, twin falls, high return group and right-hand setback', () => {
  near(top(0.6, 0.18), 9.97)
  near(top(4.3, 0.18), 9.47)
  near(top(5, 3), 8.797)
  near(top(5, 13.5), 9.447)
  near(top(5, 23.5), 8.887)
  near(top(1, 15), 11.32)
  assert.ok(top(10.3, 6) > 8.9)
  assert.equal(top(10.3, 10), undefined)
})

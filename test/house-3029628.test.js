import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { draw } from '../src/house-3029628.js'
import spec from '../surveys/3029628.json' with { type: 'json' }

import { studiesFor } from '../src/study.js'
import { classifyRings } from '@mapbox/vector-tile'

test('135 Eastern Parkway: exact tile part only', () => {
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

test('both low decks, setback roofs, central top and open courts survive packing', () => {
  near(top(17, 2), 46.36)
  near(top(43, 2), 46.36)
  near(top(8, 7), 49.56)
  near(top(45, 9), 49.56)
  near(top(27, 25.5), 54.52)
  near(top(37, 42), 46.36)
  near(top(9, 27), 52.95)
  assert.equal(top(28, 5), undefined)
  assert.equal(top(25, 36), undefined)
  near(top(29.42, 8.38), 3.21)
})

test('west face: seven singles between paired windows; near face has a separate alignment', () => {
  const centers = [2.54, 3.57, 6.53, 8.69, 10.84, 12.99, 15.13, 17.28, 19.44, 22.39, 23.42]
  for (let floor = 0; floor < 15; floor++) {
    const y = floor ? 4.65 + (floor - 1) * 3.025 : 1.04
    for (const x of centers) assert.ok(hit(x, y, -1).kind > 9.125, `${x} at ${y}`)
  }
  const east = hit(48.3, 29.1, -1)
  assert.ok(east.kind > 9.125)
  near(east.d, -0.113, 0.01)
})

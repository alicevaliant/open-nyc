import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { draw } from '../src/house-2002459.js'
import spec from '../surveys/2002459.json' with { type: 'json' }

import { studiesFor } from '../src/study.js'
import { classifyRings } from '@mapbox/vector-tile'

test('558 Grand Concourse dispatches on exactly one matched part', () => {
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
const top = (x, d) => hit(x, 90, d, 0, -1, 0)?.y

test('The ring includes a low terrace; the central roof steps up twice behind the street wall', () => {
  near(top(35, 1.84), 1.14)
  near(top(35, 5.25), 13.56)
  near(top(35, 15), 17.14)
  near(top(35, 48), 21.38)
  near(top(18, 18), 21.16)
  near(top(7, 18), 13.56)
  assert.equal(top(35, -5), undefined)
})

test('Seven tall lights, three deeper entries, five north bays, two louvred heads', () => {
  for (const [i,x] of spec.fit.front.entries()) {
    const a = hit(x + 0.2, 11.05, 0)
    assert.equal(a.kind, 9.375)
    near(a.d, i >= 2 && i <= 4 ? 3.77 : 3.29)
    assert.equal(hit(x + 2.28, 11.05, 0).kind, 0)
  }
  for (const [i,x] of spec.fit.north.entries()) {
    const d = 3.25 - x + 0.2
    assert.equal(hit(1, 8.78, d, 1, 0, 0).kind, 9.375)
    assert.equal(hit(1, 11.05, d, 1, 0, 0).kind, i === 1 || i === 2 ? 0 : 9.375)
  }
  for (let i = 0; i < 8; i++) near(top(35, -0.18 - i * 0.36), 1.14 * (1 - i / 8))
})

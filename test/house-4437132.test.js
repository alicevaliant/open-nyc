import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { draw } from '../src/house-4437132.js'
import spec from '../surveys/4437132.json' with { type: 'json' }

import { studiesFor } from '../src/study.js'
import { classifyRings } from '@mapbox/vector-tile'

test('Elmhurst Hospital Center dispatches on exactly one matched part', () => {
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

test('Broadway: two single rows, then four-light groups; lower wings project nearly nine metres', () => {
  for (const y of [37.55, 34.1]) {
    for (let j = 0; j < 24; j++) {
      const x = -52.24 + 3.36 * j
      const pane = hit(x, y, 0)
      assert.equal(pane.kind, 9.375)
      near(pane.d, 12.3)
      near(hit(x + 1.15, y, 0).d, 12.1)
    }
  }
  for (const y of [30.65, 27.2, 23.75, 20.3, 16.85, 13.4, 9.95]) {
    for (const x of [-16.96, -10.24, -3.52]) {
      for (const dx of [-1.98, -0.66, 0.66, 1.98]) {
        const a = hit(x + dx, y, 0)
        near(a.d, 12.3)
        assert.equal(a.kind, 9.375)
      }
      near(hit(x, y, 0).d, 12.223)
    }
  }
  for (const x of [-47.33, -33.98, -30.29, -28.65, 7.97]) near(hit(x, 20.12, 0).d, 2.98)
  for (const y of [30.45, 27.02, 23.55, 20.11, 16.66]) near(hit(-66.4, y, 0).d, 8.28)
})

test('Broadway plant, podium, spine and both diagonal branches', () => {
  near(top(-41, -6), 4.57)
  near(top(-36, 1.2), 8.06)
  near(top(-37, 6), 21.96)
  near(top(15, 6), 21.98)
  near(top(-20, 16), 40.4)
  near(top(-35, 19), 47.08)
  near(top(8, 21), 46)
  near(top(-12, 35), 47.2)
  near(top(20, 44), 16.75)
  near(top(-37, 85), 40.41)
  near(top(15, 71), 35.73)
  near(top(23, 139), 12.33)
  assert.equal(top(-41, -14), undefined)
})

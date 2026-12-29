import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { draw } from '../src/house-4437128.js'
import spec from '../surveys/4437128.json' with { type: 'json' }

import { studiesFor } from '../src/study.js'
import { classifyRings } from '@mapbox/vector-tile'

test('P.S. 212Q matches only the 82nd Street school shell', () => {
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

test('Four pediments, paired lamp piers and the recessed school doorway', () => {
  for (const x of [11.55, 20.13, 35.94, 44.56]) {
    near(top(x, 0.16), 20.45)
    for (const dx of [-1.51, 0, 1.51]) {
      const glass = hit(x + dx + 0.13, 11.36, -2)
      near(glass.d, 0.136)
      assert.equal(glass.kind, 9.375)
    }
  }
  near(hit(28.23, 11.64, -2).d, 0.09)
  near(hit(27.12, 1.76, -2).d, 0.611)
  near(hit(27.98, 5.26, -2).d, -1.59)
  for (const x of [23.82, 32.14]) near(top(x, -1.2), 7.678)
  near(top(28, -1.35), 6.37)
})

test('Distinct front, spine and rear decks; northwest and southeast pyramids', () => {
  near(top(6, 4.1), 17.63)
  near(top(20, 13.8), 21.66)
  near(top(26, 23), 5.56)
  near(top(47, 13), 24.92)
  near(top(-2.42, 1.29), 27.46)
  near(top(47.77, 17.63), 29)
  near(top(-1.42, 1.29), 25.568)
  assert.equal(top(5, -2), undefined)
})

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import { draw } from '../src/house-3053009.js'
import spec from '../surveys/3053009.json' with { type: 'json' }

test('only the matched building part selects the 3053009 reconstruction', () => {
  const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
  const tile = decode(gunzipSync(readFileSync(file)))
  const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
  const study = studiesFor(spec.tile.join(','))
  const matches = feature.loadGeometry().filter((ring) => study(feature, [ring], 3053009))
  assert.equal(matches.length, 1)
  assert.equal(study(feature, matches, 3053009 + 1), undefined)
  assert.equal(study(feature, [[...matches[0]].reverse()], 3053009), undefined)
})

const batch = new Batch()
draw(batch, spec)
const { position, index, detail } = batch.pack()
const [[x0, z0], [x1, z1]] = spec.ring, n = Math.hypot(x1 - x0, z1 - z0)
const u = (x1 - x0) / n, v = (z1 - z0) / n, points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - x0 * TILE / 4096, z = position[i + 2] - z0 * TILE / 4096
  points.push(new Vector3(u * x + v * z, position[i + 1] + 0.68, v * x - u * z))
}
function hit(x, y, d, up = false) {
  const ray = new Ray(new Vector3(x, y, d), up ? new Vector3(0, -1, 0) : new Vector3(0, 0, 1))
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
const top = (x, d) => hit(x, 30, d, true)?.y
function near(value, expected) {
  assert.ok(Math.abs(value - expected) < 0.005, `${value} vs ${expected}`)
}

test('packed geometry stays finite, nondegenerate and within the individual mesh budget', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length / 3 < 12000)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})

test('Macon: paired sash, two barred arches and arcade across the central plane', () => {
  for (const x of [8, 12.95]) {
    for (const h of [5.8, 9]) {
      near(hit(x, h, -3).d, -0.15)
      for (const dx of [-0.52, 0.52]) assert.equal(hit(x + dx, h, -3).kind, 9.375)
    }
  }
  for (const x of [11.95, 13.91]) near(hit(x, 2, -3).d, -0.09)
  for (let i = 0; i < 8; i++) assert.equal(hit(6.44 + i * 1.18, 13.79, -3).kind, 9.375)
  near(hit(8, 15.31, -3).d, -0.45)
})

test('plate, twin raised cores, turrets and mapped open notches', () => {
  for (const d of [7, 54]) near(top(11, d), 18)
  for (const d of [16, 46.4]) near(top(10, d), 20.75)
  for (const [x, d] of [[2.37, 2.43], [19.22, 2.52], [18.96, 26.53]]) near(top(x, d), 21.84)
  for (const d of [20, 31, 42]) assert.equal(top(4, d), undefined)
})

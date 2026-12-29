import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1018039.json' with { type: 'json' }

const file = new URL('../public/harbor/14-' + spec.tile.join('-') + '.gz', import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
const select = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry().filter((ring) => select(feature, [ring], spec.bin))
assert.equal(rings.length, 1)
assert.equal(select(feature, rings, spec.bin + 1), undefined)
const batch = new Batch()
select(feature, rings, spec.bin)(batch)
const { position, index, detail } = batch.pack()
const points = []
const [[ox, oz], [bx, bz]] = spec.ring
const w = Math.hypot(bx - ox, bz - oz), u = (bx - ox) / w, v = (bz - oz) / w
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - (ox * TILE) / 4096, z = position[i + 2] - (oz * TILE) / 4096
  points.push(new Vector3(u * x + v * z, position[i + 1] + 0.68, u * z - v * x))
}
function hit(x, y, d, dx = 0, dy = 0, dd = -1) {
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
const top = (x, d) => hit(x, 30, d, 0, -1, 0)?.y

test('1018039: no collapsed faces in the packed study', () => {
  assert.ok(index.length > 0 && index.length <= 12000 * 3)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})

test('East 23rd Street: crest profile, stone ribs and twelve square centres', () => {
  for (const [x, y] of [[0.45, 17.91], [1.2, 17.22], [1.95, 16.42], [2.5, 15.7], [3.3, 15], [6, 14.07]]) {
    near(top(x, -0.15), y)
    near(top(16 - x, -0.15), y)
  }
  for (let i = 0; i < 7; i++) near(hit(4.115 + 1.298 * i, 11.21, 1).d, 0.063)
  for (let i = 0; i < 12; i++) near(hit(0.9 + 1.292 * i, 7.01, 1).d, 0.093)
  near(hit(2.84, 8.66, 1).d, 0.14)
  near(hit(13.18, 8.66, 1).d, 0.14)
})

test('East 23rd Street: roof pitches down to rear, canopy stands over a recessed entrance', () => {
  near(top(6, -5), 11.391)
  near(top(6, -25), 10.155)
  near(top(6, -14), 13.14)
  near(top(9, 3), 4.78)
  near(top(9, 5.7), 5.27)
  for (const x of [0.26, 3.2, 6.19]) near(hit(x, 2, 6).d, -0.014)
  near(hit(9, 2, 6).d, -1.11)
  near(hit(9.5, 2, 6).d, -1.088)
  near(hit(9.5, 2, 6).kind, 9.375)
  assert.equal(top(9, 6.01), undefined)
})

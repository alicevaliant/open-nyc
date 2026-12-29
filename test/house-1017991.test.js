import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1017991.json' with { type: 'json' }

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
const top = (x, d) => hit(x, 60, d, 0, -1, 0)?.y

test('1017991: no collapsed faces in the packed study', () => {
  assert.ok(index.length > 0 && index.length <= 12000 * 3)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})

test('Lexington upper lights, round heads, portico and two projecting balconies', () => {
  for (const x of [3.08, 5.79, 7.13, 8.53, 10.96, 13.05, 15.18, 17.27, 19.34, 21.43, 23.98, 25.28, 26.62, 30.2]) {
    near(hit(x, 24.15, 3).d, -0.16)
    near(hit(x, 35.56, 3).kind, 9.375)
  }
  near(hit(3.58, 35.6, 3).d, 0)
  for (const x of [7.1, 25.35]) near(hit(x, 26.94, 3).d, 0.84)
  near(hit(16, 12.89, 3).d, 0.84)
  for (const x of [11.42, 13.56, 18.8, 20.94]) near(hit(x, 3, 3).d, 1.38)
  near(hit(15.7, 2.75, 3).kind, 9.375)
  for (let i = 0; i < 4; i++) near(hit(16, 2, 1.7 + i * 0.27, 0, -1, 0).y, 0.64 - i * 0.16)
  assert.ok(points.every(p => p.z < 2.68))
})

test('park return, court notch and stepped roof survive packing', () => {
  for (const d of [1.96, 3.33, 5.19, 6.98, 8.35, 10.45, 11.81, 13.49, 15.25, 16.61]) {
    near(hit(37, 17.1, -d, -1, 0, 0).kind, 9.375)
  }
  for (const d of [5.19, 13.49]) near(hit(37, 7.1, -d, -1, 0, 0).kind, 0)
  near(top(18, -3), 43.98)
  near(top(25, -15), 45.84)
  near(top(14.5, -11), 46.93)
  near(top(11.61, -12.8), 52.47)
  assert.equal(top(18, -17), undefined)
})

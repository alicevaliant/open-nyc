import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/5008392.json' with { type: 'json' }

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

test('5008392: no collapsed faces in the packed study', () => {
  assert.ok(index.length > 0 && index.length <= 12000 * 3)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})

test('lower street end, main hip, porch ridge and clipped east wing remain distinct', () => {
  near(top(2, -1), 7.0734)
  near(top(3, -11.4), 8.34, 0.01)
  near(top(-3, -11.43), 8.4)
  near(top(7.52, -17.2), 9.359)
  near(top(11.25, -10), 4.5)
  assert.ok(top(15.5, -15.25) < 4.04)
  assert.equal(top(15.5, -12.6), undefined)
})

test('three shaded lights per floor, west entrance and an open portico behind the crossing rail', () => {
  for (const x of [1.26, 4.83, 8.64]) {
    for (const y of [2.13, 5.24]) {
      const glass = hit(x, y, 2)
      assert.equal(glass.kind, 9.375)
      near(glass.d, -0.208)
    }
    assert.ok(hit(x, 5.88, 2).d > 0.24)
  }
  const west = (z) => hit(-6, 2.8, z, 1, 0, 0).distance
  near(west(-9.31), 5.42)
  for (const z of [-7.08, -9.89, -12.7, -15.51]) assert.ok(west(z) < 1.87)
  near(west(-8.48), 5.15, 0.011)
})

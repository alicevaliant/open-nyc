import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/2043514.json' with { type: 'json' }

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
const [[ox, oz], [bx, bz]] = [spec.ring[0], spec.ring[1]]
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

test('2043514: no collapsed faces in the packed study', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length > 0 && index.length <= 12000 * 3)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})

test('2043514: the square belfry rises above the cross-gable and the stepped nave', () => {
  near(top(11.49, -2.54), 28.64)
  near(top(5.6, -2.48), 13.98)
  near(top(5.6, -1.28), 12.6)
  near(top(11.59, -25), 15.012)
  near(top(7.4, -25), 11.5)
  near(top(11.72, -43), 13.572)
  near(top(20.3, -43), 4.72)
  near(top(-3, -11.3), 5.31)
  assert.equal(top(2, -22), undefined)
})

test('2043514: side lancets, deeper entrance and stair clear the walk', () => {
  near(hit(5.18, 7.6, 4).d, -0.055)
  assert.ok(hit(5.18, 7.6, 4).kind > 9.125)
  assert.ok(hit(0, 8, -2.73, 1, 0, 0).kind > 9.125)
  near(hit(11.83, 2.6, 4).d, 0.431)
  near(hit(11.25, 12.8, 4).d, 0.7)
  for (let i = 0; i < 7; i++) near(top(9.5, 1.2 + i * 0.295), (7 - i) * 1.15 / 7)
  assert.equal(top(9.5, 3.2), undefined)
})

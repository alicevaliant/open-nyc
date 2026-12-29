import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/5095332.json' with { type: 'json' }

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

test('5095332: no collapsed faces in the packed study', () => {
  assert.ok(index.length > 0 && index.length <= 12000 * 3)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})

test('the arched closure is recessed behind shaped stones and the separate notice', () => {
  near(hit(32.08, 1.8, 2).d, 0.4)
  near(hit(31.37, 1.47, 2).d, 0.466)
  near(hit(31.685, 2.73, 2).d, 0.4)
  near(hit(31.685, 3.07, 2).d, 0.748)
  assert.ok(hit(30.29, 2.54, 2).d > 0.65)
  near(hit(29, 1.17, 2).d, -0.13)
  near(hit(29, 0.67, 2).d, 0.35)
  near(hit(29, 0.12, 2).d, 1.31)
  for (const { z } of points) assert.ok(z < 1.345)
})

test('the hall has a raised center, a separate parapet and a lower connecting terrace', () => {
  const grade = x => Math.max(0, 1.28 - 0.045 * x)
  near(top(3, -4) + grade(3), 1.988)
  near(top(5.415, -6.705) + grade(5.415), 4.41)
  near(top(3, -13.4) + grade(3), 2.96)
  near(top(5, -15.25), 0.037)
  near(top(17, -1.7) + grade(17), 3.176)
  near(top(23, -4.7) + grade(23), 0.89)
  near(top(23, -5.5) + grade(23), 1.81)
  near(top(31, -3.3), 3.4795)
  near(top(31.72, 0.55), 3.9)
  assert.equal(top(23, -6.5), undefined)
})

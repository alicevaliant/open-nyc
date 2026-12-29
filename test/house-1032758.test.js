import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1032758.json' with { type: 'json' }

const batch = new Batch()
const tile = decode(gunzipSync(readFileSync(new URL('../public/harbor/14-4825-6155.gz', import.meta.url))))
const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
const match = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1032758))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 1032758 + 1), undefined)
match(feature, rings, 1032758)(batch)
const { position, index, detail } = batch.pack()
const [[x0, z0], [x1, z1]] = spec.ring
const length = Math.hypot(x1 - x0, z1 - z0), u = (x1 - x0) / length, v = (z1 - z0) / length
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - x0 * TILE / 4096, z = position[i + 2] - z0 * TILE / 4096
  points.push(new Vector3(u * x + v * z, position[i + 1] + 0.68, v * x - u * z))
}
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
function near(value, expected) {
  assert.ok(Math.abs(value - expected) < 0.006, `${value} vs ${expected}`)
}
const top = (x, d) => hit(x, 70, d, 0, -1, 0)?.y

test('1032758: packed survey has finite, nondegenerate triangles', () => {
  assert.ok(index.length < 12000 * 3)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})

test('Holy Trinity: deep shadowed portals, paired shafts and radial glazing', () => {
  for (const x of [7.26, 11.72, 16.18]) {
    const door = hit(x, 1.8, -1)
    assert.equal(door.kind, 9.25)
    near(door.d, 0.547)
    near(hit(x, 3.44, -1).d, -0.24)
    near(hit(x + 0.3, 7.45, -1).d, 0.128)
  }
  for (const x of [9.24, 9.74, 13.7, 14.2]) assert.ok(hit(x, 1.7, -1).d < -0.4)
  near(hit(11.72, 13.2, -1).d, 0.21)
  near(hit(11.72, 14.67, -1).d, -0.14)
  for (let i = -6; i <= 6; i++) {
    const y = 19.45 - 0.492 * Math.abs(i)
    assert.equal(hit(11.72 + i * 1.035, y, -1).kind, 9.375)
  }
})

test('Holy Trinity: cross, twin drums and distinct crossing dome above both barrels', () => {
  near(top(11.72, 0.6), 25.82)
  near(top(2.425, 2.715), 23.2)
  near(top(20.836, 2.395), 23.2)
  near(top(11.96, 4.3), 17.93)
  near(top(11.96, 31), 17.93)
  near(top(11.96, 17.9), 27.71)
  near(top(17.96, 17.9), 3.85 + 19.07 * Math.sqrt(1 - (6 / 14.5) ** 2))
})

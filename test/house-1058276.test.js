import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1058276.json' with { type: 'json' }

const batch = new Batch()
const tile = decode(gunzipSync(readFileSync(new URL('../public/harbor/14-4826-6153.gz', import.meta.url))))
const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
const match = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1058276))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 1058276 + 1), undefined)
match(feature, rings, 1058276)(batch)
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
const top = (x, d) => hit(x, 80, d, 0, -1, 0)?.y

test('1058276: packed survey has finite, nondegenerate triangles', () => {
  assert.ok(index.length < 12000 * 3)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})

test('1058276: laser shelf, diamond ends and stepped rear', () => {
  near(top(8, 6), 18.61)
  near(top(28, 4), 23.5)
  near(top(28, 1.68), 23.96)
  for (const x of [0, 55]) near(top(x, 2.34), 21.94)
  near(top(8, 16), 9.82)
  near(top(20, 21), 7.38)
  near(top(38, 19), 10.41)
  near(top(52, 19), 20.31)
})

test('1058276: glass blocks over ribbon, recessed entrance below projecting canopy', () => {
  for (let i = 0; i < 8; i++) {
    const x = 6.25 + i * 6.1
    assert.equal(hit(x + .15, 13.49, -3).kind, 9.25)
    assert.equal(hit(x + .8, 13.49, -3).kind, 0)
  }
  near(hit(30, 11.15, -3).d, -.007)
  near(hit(20, 1.65, -4).d, .292)
  near(top(20, -2.6), 3.58)
  assert.equal(top(20, -3), undefined)
})

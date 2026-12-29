import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1073539.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const match = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry().filter(r => match(feature, [r], spec.bin))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const batch = new Batch()
match(feature, rings, spec.bin)(batch)
const { position, index, detail } = batch.pack()
const [a, b] = spec.ring
const angle = Math.atan2(b[1] - a[1], b[0] - a[0])
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
  points.push(new Vector3(x, position[i + 1] + 0.68 + 6.89, z).applyAxisAngle(new Vector3(0, 1, 0), angle))
}
function probe(origin, direction) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...direction))
  const p = new Vector3()
  let nearest = Infinity, hit
  for (let i = 0; i < index.length; i += 3) {
    if (!ray.intersectTriangle(points[index[i]], points[index[i + 1]], points[index[i + 2]], false, p)) continue
    const d = p.distanceTo(ray.origin)
    if (d < nearest) {
      nearest = d
      hit = { y: p.y, z: p.z, kind: detail[3 * index[i] + 2] }
    }
  }
  return hit
}
const front = (x, y) => probe([x, y, 2], [0, 0, -1])
const top = (x, d, y = 160) => probe([x, y, -d], [0, -1, 0]).y
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('1776 Second Avenue: packed mesh and laser steps including the low north projection', () => {
  assert.ok(position.every(Number.isFinite) && index.length <= 36000)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9)
  }
  near(top(18, 21), 22.94)
  near(top(10, 1), 133.4)
  near(top(10, 15), 137.1)
  near(top(10, 10), 142.81)
  near(top(1, 13), 150.13)
})

test('southwest stack is open for sixteen decks, then closes; check intermediate lips on photo', () => {
  const [, , , k, m, c, g, h] = spec.fit.southProjection
  const lips = new Map([[4, 388], [7, 344], [10, 303], [13, 265], [16, 230]])
  for (let i = 3; i <= 18; i++) {
    const y = top(0.5, 1, 30.5 + 2.755 * i)
    near(y, 29 + 2.755 * i)
    assert.ok(front(0.5, y + 1.6).z < -3.5)
    if (lips.has(i)) {
      const py = (0.5 * k + y * m + c) / (1 + 0.5 * g + y * h)
      assert.ok(Math.abs(py - lips.get(i)) < 2)
    }
  }
  assert.equal(front(0.5, 83.5).kind, 9.375)
  assert.equal(front(5.6, 60.4).kind, 0)
  assert.equal(front(5.3, 60.4).kind, 9.375)
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1006836.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1006836))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1006836)(m)
const { position, index, detail } = m.pack()
const [a, b] = spec.ring
const angle = Math.atan2(b[1] - a[1], b[0] - a[0])
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
  points.push(new Vector3(x, position[i + 1] + 0.68, z).applyAxisAngle(new Vector3(0, 1, 0), angle))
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
      hit = { x: p.x, y: p.y, z: p.z, kind: detail[3 * index[i] + 2] }
    }
  }
  return hit
}
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 70, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('1006836 production match has a bounded, nondegenerate mesh', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    assert.ok(new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]]).getArea() > 1e-9)
  }
})

test('1006836 projected opening controls survive mesh packing', () => {
  const { matrix, controls } = spec.fit
  for (const [x, y, u, v] of controls) {
    const point = points.find(p => Math.hypot(p.x - x, p.y - y) < 0.001 && p.z > -0.5)
    assert.ok(point, `missing ${x}, ${y}`)
    const [r, s, w] = matrix.map(([a, b, c]) => a * point.x + b * point.y + c)
    assert.ok(Math.hypot(r / w - u, s / w - v) < 6)
  }
})

test('Second Avenue: stepped front and sloping hall edges survive packing', () => {
  near(top(6, 4).y, 11.32)
  near(top(29, 2).y, 11.6)
  near(top(6, 17).y, 23.94)
  near(top(22, 20).y, 16.69)
  assert.ok(top(22, 11).y < 15 && top(22, 31).y < 15)
  near(top(28, 30).y, 19.52)
  near(front(22.5, 4, 8).z, 5.28)
  near(front(22.5, 10).z, 0.135)
  assert.equal(front(15.12, 8.6).kind, 9.375)
})

test('Second Avenue: only the duplicate in the 64-unit margin is suppressed', () => {
  const other = decode(gunzipSync(readFileSync(new URL('../public/harbor/14-4824-6159.gz', import.meta.url))))
  const f = [...features(other.building)].find(f => f.id === 33403970)
  const select = studiesFor('4824,6159')
  const clipped = f.loadGeometry().filter(r => select(f, [r], spec.bin))
  assert.equal(clipped.length, 1)
  assert.ok(clipped[0].every(p => p.y >= -64 && p.y < 0))
  assert.equal(f.properties.render_height, feature.properties.render_height)
  const duplicate = new Batch()
  select(f, clipped, spec.bin)(duplicate)
  assert.equal(duplicate.indices.length, 0)
  assert.equal(select(f, clipped, 0), undefined)
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1046986.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const select = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry().filter(r => select(feature, [r], spec.bin))
assert.equal(rings.length, 1)
assert.equal(select(feature, rings, 1046985), undefined)
const batch = new Batch()
select(feature, rings, spec.bin)(batch)
const { index, position, detail } = batch.pack()
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - 8869 * TILE / 4096, z = position[i + 2] + 17051 * TILE / 4096
  points.push(new Vector3((15 * x + 8 * z) / 17, position[i + 1] + 0.68, (15 * z - 8 * x) / 17))
}

function probe(origin, direction) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...direction))
  let distance = Infinity, nearest
  for (let i = 0; i < index.length; i += 3) {
    const p = ray.intersectTriangle(points[index[i]], points[index[i + 1]], points[index[i + 2]], false, new Vector3())
    if (p && p.distanceTo(ray.origin) < distance) {
      distance = p.distanceTo(ray.origin)
      nearest = { ...p, kind: detail[index[i] * 3 + 2] }
    }
  }
  return nearest
}
const front = (x, y) => probe([x, y, 2], [0, 0, -1])
const cap = (x, d) => probe([x, 32, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('55 East 90th: one intact pack bounded by the skewed party walls', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length > 0 && index.length <= 36000)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9)
  }
  assert.equal(cap(0.23, 19), undefined)
  near(cap(7.95, 19).y, 21.1)
  near(cap(3.7, 0.24).y, 22.15)
  near(cap(1.97, 7.85).y, 23.68)
  near(cap(6.17, 8.33).y, 22.6)
})

test('three recessed lights over each ledge, two arch courses and a deeper entry', () => {
  for (const y of [5.24, 8.46, 12.13, 15.57, 18.74]) {
    for (const x of [1.92, 4.02, 6.1]) {
      const pane = front(x, y)
      near(pane.z, -0.19)
      assert.equal(pane.kind, 9.375)
    }
    near(front(2.89, y).z, 0)
  }
  near(front(3.95, 2.89).z, -0.39)
  near(front(3.95, 3.21).z, 0.09)
  near(front(3.95, 3.47).z, 0.045)
  near(front(4.03, 16.93).z, 0.174)
})

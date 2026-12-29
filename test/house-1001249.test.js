import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1001249.json' with { type: 'json' }

const tile = decode(gunzipSync(readFileSync(new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url))))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry()
const mesh = new Batch()
assert.equal(match(feature, rings, 0), undefined)
match(feature, rings, spec.bin)(mesh)
const { position, index, detail } = mesh.pack()
const [a, b] = spec.ring
const angle = Math.atan2(b[1] - a[1], b[0] - a[0])
const vertices = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
  vertices.push(new Vector3(x, position[i + 1] + 0.68, z).applyAxisAngle(new Vector3(0, 1, 0), angle))
}
function probe(origin, direction) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...direction))
  const point = new Vector3()
  let hit, nearest = Infinity
  for (let i = 0; i < index.length; i += 3) {
    if (!ray.intersectTriangle(vertices[index[i]], vertices[index[i + 1]], vertices[index[i + 2]], false, point)) continue
    const distance = ray.origin.distanceTo(point)
    if (distance < nearest) {
      hit = { y: point.y, z: point.z, kind: detail[3 * index[i] + 2] }
      nearest = distance
    }
  }
  return hit
}
const top = (x, d) => probe([x, 160, -d], [0, -1, 0]).y
const front = (x, y) => probe([x, y, 10], [0, 0, -1])
const near = (x, y) => assert.ok(Math.abs(x - y) < 0.002, `${x} vs ${y}`)

test('1001249: bounded mesh, no collapsed faces', () => {
  assert.ok(index.length <= 36000)
  for (let i = 0; i < index.length; i += 3)
    assert.ok(new Triangle(vertices[index[i]], vertices[index[i + 1]], vertices[index[i + 2]]).getArea() > 1e-9)
})

test('1001249: the two lanterns stand above separate drums, not a full 119 m slab', () => {
  near(top(4.56,5.12),119)
  near(top(27.93,4.95),119)
  near(top(16,8),102.17)
  near(top(6,18),106.44)
  near(top(25,25),98.69)
})

test('1001249: three, five pairs, three; inset centre and projecting balcony slabs', () => {
  for (const y of [35.1,56.7,78.1,95.6]) {
    for (const x of [2.41,4.28,6.15,26.34,28.21,30.08]) {
      assert.equal(front(x,y).kind,9.375)
      near(front(x,y).z,0.388)
    }
    for (const x of [9.64,12.94,16.24,19.54,22.84]) {
      assert.equal(front(x,y).kind,0)
      for (const offset of [-0.54,0.54]) {
        assert.equal(front(x+offset,y).kind,9.375)
        near(front(x+offset,y).z,0.058)
      }
    }
  }
  for (const y of [39.16,69.8])
    for (const x of [4.28,28.21]) near(front(x,y+0.07).z,1.65)
  for (const y of [44,86.13]) near(front(16,y+0.07).z,1.65)
})

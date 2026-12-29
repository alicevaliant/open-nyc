import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1052012.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1052012))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1052012)(m)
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
const top = (x, d) => probe([x, 110, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('1052012 production match has a bounded, nondegenerate mesh', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    assert.ok(new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]]).getArea() > 1e-9)
  }
})

test('St Cecilia: seven lights behind the tripartite vaulted porch and a glazed oculus', () => {
  for (let i = -3; i <= 3; i++) {
    const hit = front(5.67 + i * 1.55, 8.7)
    assert.ok(hit.kind > 9.125)
    near(hit.z, -2.92)
  }
  for (const x of [1.89, 5.67, 9.45]) {
    assert.ok(front(x, 3.65).z < -2.5)
    assert.ok(front(x, 6.26).z >= -0.002)
  }
  assert.ok(front(5.69, 19.89).kind > 9.125)
  near(top(5.72, -1.03).y, 1.04 * 4 / 6)
})

test('East 106th: both tower hips, nave ridge, rear fall and lower annex', () => {
  near(top(2, 15).y, 20.107 + 2 * (25.91 - 20.107) / 5.73)
  near(top(5.73, 13).y, 25.91)
  near(top(5.73, 29.25).y, 23.03)
  near(top(27, 28).y, 8.158 + 0.048 * 27)
  for (const x of [-3.02, 14.48]) near(top(x, 4.9).y, 18.07 + 0.68 * 1.45)
  assert.equal(top(26, 19), undefined)
})

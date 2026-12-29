import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Euler, Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1007207.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1007207))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1007207)(m)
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
const top = (x, d) => probe([x, 40, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('43 Crosby: projected trim clears shop and spans four stair landings', () => {
  assert.ok(index.length <= 36000)
  for (const p of points) {
    assert.ok(p.z < 1.05 && p.z > -27.5 && p.x > -0.01 && p.x < 7.62)
    if (p.z > 0.001) assert.ok(p.y > 4.29)
  }
  for (let i = 0; i < index.length; i += 3) {
    const triangle = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(triangle.getArea() > 0)
  }
  const shop = front(2.7, 2)
  near(shop.z, 0)
  assert.equal(shop.kind, 1.238037109375)
  for (const y of [4.96, 8.36, 11.76, 15.16]) {
    for (const x of [1.18, 2.6, 3.77, 4.92, 6.34]) {
      assert.equal(front(x, y + 1, 0.07).kind, 9.375)
    }
    near(front(6.24, y + 0.98).z, 0.99)
  }
  near(front(0.89, 7.56).z, 0.03)
  near(front(0.76, 7.56).z, 0.094)
  near(front(5.13, 6.62, 0.91).z, 0.87)
})

test('43 Crosby: front parapet and low roofs enclose a higher central stack', () => {
  for (const [d, h] of [[0.25,20.02], [3,18.72], [8,23], [11.7,25.4], [16,23], [23,18.73]]) {
    near(top(3, d).y, h)
  }
  near(top(6, 11.7).y, 23)
})

test('43 Crosby: glass corners and first stringer project near the photograph marks', () => {
  const rotation = new Euler(-0.369023, 0.32336, -0.074159, 'ZYX')
  for (const [x, y, z, u, v] of [
    [0.705, 4.995, 0.033, 71, 314], [1.725, 7.035, 0.033, 129, 213],
    [0.705, 8.395, 0.033, 94, 170], [6.895, 10.435, 0.033, 383, 31],
    [4.22, 4.92, 0.87, 217, 278], [5.94, 8.32, 0.87, 321, 93],
  ]) {
    const p = points.find(q => q.distanceTo(new Vector3(x, y, z)) < 0.001)
    assert.ok(p)
    const q = new Vector3(p.x, -p.y, -p.z).applyEuler(rotation)
    const scale = 533.48 / (q.z + 9.060793)
    const dx = (q.x - 4.463956) * scale + 250 - u
    const dy = (q.y + 4.359401) * scale + 333 - v
    assert.ok(Math.hypot(dx, dy) < 6, `${dx}, ${dy}`)
  }
})

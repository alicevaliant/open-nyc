import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1008831.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1008831))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1008831)(m)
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
const top = (x, d) => probe([x, 85, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('1008831: packed study keeps a bounded street projection and valid triangles', () => {
  assert.ok(index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (const p of points) assert.ok(p.z < 1.11 && p.y > -0.69)
  for (let i = 0; i < index.length; i += 3) {
    const area = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]]).getArea()
    assert.ok(area > 1e-9)
  }
})

test('715 Broadway: deep paired openings on both faces, stepped rustication and one door', () => {
  const washington = (u, y) => probe([-2, y, u - 44.19], [1, 0, 0])
  for (const x of [2.4, 7, 11.7]) {
    near(front(x, 24.6).z, 0.09)
    for (const side of [-0.64, 0.64]) assert.ok(front(x + side, 24.6).kind > 9.125)
  }
  for (const u of [2.26, 6.85, 11.45, 16.15, 20.95, 25.75, 30.8, 35.91, 41.44]) {
    assert.ok(washington(u + 0.65, 20.2).kind > 9.125)
    assert.ok(washington(u, 20.2).x < 0)
  }
  assert.ok(washington(30.8, 2.65).x < 0.1)
  assert.ok(washington(35.91, 2.65).x > 0.1)
  near(front(4.45, 3.2).z, 0.37)
  near(front(4.45, 3.03).z, 0.19)
  near(front(4.45, 15.29).z, 0.88)
})

test('715 Broadway: lower roof plate, major raised masses and rear recess', () => {
  near(top(3, 15).y, 50.75)
  near(top(8, 3).y, 53.77)
  near(top(16, 6).y, 54.8)
  near(top(19, 25).y, 56.53)
  near(top(13, 34).y, 60.2)
  assert.equal(top(25, 34), undefined)
})

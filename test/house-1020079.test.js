import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1020079.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1020079))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1020079)(m)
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

test('1020079: packed study keeps a bounded street projection and valid triangles', () => {
  assert.ok(index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (const p of points) assert.ok(p.z < 1.11 && p.y > -0.69)
  for (let i = 0; i < index.length; i += 3) {
    const area = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]]).getArea()
    assert.ok(area > 1e-9)
  }
})

test('207 East 32nd: door right, continuous balconies, paired crowns and glazed openings', () => {
  near(front(4.9, 2.7).z, -0.219)
  near(front(1.42, 2.7).z, -0.18)
  for (const x of [2.14, 5.16]) {
    for (const y of [7.3, 11.1, 15.1]) assert.ok(front(x + 0.22, y).kind > 9.125)
    assert.ok(front(x, 9).z > 0.27)
    assert.ok(front(x, 17.34).z > 0.2)
  }
  near(front(3.4, 5.22).z, 1.1)
  near(front(3.4, 13.5).z, 0.84)
  assert.ok(front(3.4, 11).z < 0.02)
})

test('207 East 32nd: shallow valley, rising rear roof and retained footprint notch', () => {
  near(top(3, 2).y, 17.086)
  near(top(3, 9.444).y, 16.826)
  near(top(3, 24).y, 17.313)
  near(top(0.2, 2).y, 19.5)
  assert.ok(top(1, 29))
  assert.equal(top(5, 29), undefined)
})

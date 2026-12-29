import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/3397012.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 3397012))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 3397012)(m)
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
const top = (x, d) => probe([x, 190, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('3397012: exact tile dispatch and mesh bounds', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const t = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(t.getArea() > 1e-9)
  }
})

test('Lawrence Street: low court behind the tall slab and raised ends of the west terrace', () => {
  near(top(28, 26).y, 12.18)
  near(top(15, 2).y, 20.37)
  near(top(4, 2).y, 23.19)
  near(top(42, 3.8).y, 25.98)
  near(top(9, 10).y, 148.2)
  near(top(24, 8).y, 154.4)
  near(top(29, 16).y, 159.8)
  near(front(0.36, 18).z, -0.135)
  near(front(0.36, 16.61).z, -0.1)
  near(front(3.45, 18).z, -0.02)
})

test('Staggered cassettes above the setback line up with the left end of the photo', () => {
  const pitch = spec.fit.pitch, y = spec.fit.podium + 3 * pitch
  for (const x of [1.78, 9.54]) {
    near(front(x, y + 1.6).z, -4.884 + 0.0193 * x + 0.108)
    assert.equal(front(x, y + 1.6).kind, 0)
    near(front(x, y + pitch + 1.6).kind, 9.375)
  }
  // Two bottom corners of the solid strips on the rectified tower plane.
  for (const [x, u, v] of [[1.16, 91, 440], [8.92, 202, 502]]) {
    const w = 0.470605 * x + 0.73476 * y + 14.9403
    const px = (606.135 * x + 175.031 * y - 2466.6) / w
    const py = (541.134 * x - 127.357 * y + 19172.7) / w
    assert.ok(Math.hypot(px - u, py - v) < 6)
  }
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/3061568.json' with { type: 'json' }

const key = spec.tile.join(',')
const tile = decode(gunzipSync(readFileSync(new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url))))
const match = studiesFor(key)
const hits = []
for (const feature of features(tile.building)) {
  if (feature.id !== spec.feature && feature.id !== 3339311552) continue
  for (const ring of feature.loadGeometry()) {
    const draw = match(feature, [ring], spec.bin)
    if (!draw) continue
    assert.equal(feature.id, spec.feature)
    assert.equal(match(feature, [ring], 0), undefined)
    hits.push(draw)
  }
}
assert.equal(hits.length, 1)
const mesh = new Batch()
hits[0](mesh)
const { position, index, detail } = mesh.pack()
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
const front = (x, y) => probe([x, y, 6], [0, 0, -1])
const top = (x, d) => probe([x, 40, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('3061568: one matched ground part with bounded non-degenerate mesh', () => {
  assert.ok(index.length < 36000 && detail.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})

test('Driggs entrance: three recessed doors, landing, metal grid and gridded lunette', () => {
  for (const x of [4.63, 6.68, 8.73]) near(front(x + 0.37, 3.14).z, -0.09)
  near(top(6.2, -0.62).y, 1.68)
  near(front(6.68, 9.3).z, 0.125)
  for (const y of [8.21, 12.93]) assert.ok(front(6.2, y).kind > 9.125)
})

test('Crossing stops at the retained map drum; small domes belong to the ground part', () => {
  near(top(6.38, 3.5).y, 17.2)
  near(top(8.38, 3.5).y, 16.288)
  near(top(6, 15).y, 20.68)
  near(top(15, 14.4925).y, 17.15)
  for (const x of [-1.38, 14.03]) for (const d of [6.67, 21.97]) {
    near(top(x, d).y, 26.33)
    assert.ok(top(x + 1, d).y > 21.9)
  }
  assert.ok(points.every(p => p.y < 26.34))
})

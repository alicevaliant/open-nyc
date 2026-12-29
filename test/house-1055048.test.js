import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1055048.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1055048))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1055048)(m)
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

test('1055048 production match has a bounded, nondegenerate mesh', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    assert.ok(new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]]).getArea() > 1e-9)
  }
})


test('Malcolm Shabazz: laser sections across flat deck, globe and back projection', () => {
  near(top(4, 8).y, 13.19)
  near(top(9, 16).y, 15.9)
  near(top(10, 0.1).y, 14.44)
  const cap = top(18.185, 9.106)
  assert.ok(Math.abs(cap.y - 24.255) < 0.08)
  assert.ok(top(16.185, 9.106).y > 26)
  assert.equal(top(12, -1.4), undefined)
})

test('West 116th: ten glazed segmental heads, continuous gold panels and five projecting vents', () => {
  for (const x of [3.04, 8, 12.97, 17.94, 22.9]) {
    for (const y of [7.85, 12.05]) {
      assert.ok(front(x, y).kind > 9.125)
      near(front(x + 1.03, y).z, 0.129)
    }
    near(front(x - 0.8, 5.88).z, 0.47)
    near(front(x, 8.9).z, 0.129)
  }
  // Crown vertices projected through the four estimated wall corners.
  for (const [x, y, u, v] of [[3.04, 12.24, 149, 241], [3.04, 8.07, 137, 351],
    [12.97, 12.24, 490, 241], [12.97, 8.07, 490, 352]]) {
    const p = points.find(p => Math.abs(p.z - 0.129) < 0.002 && Math.hypot(p.x - x, p.y - y) < 0.002)
    const w = 0.002756625 * p.x + 0.007087926 * p.y + 0.850006078
    const px = (33.611228 * p.x + 3.29967 * p.y) / w
    const py = (0.823006 * p.x - 22.905974 * p.y + 505.753616) / w
    assert.ok(Math.hypot(px - u, py - v) < 5)
  }
})

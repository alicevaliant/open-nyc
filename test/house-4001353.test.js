import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/4001353.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 4001353))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 4001353)(m)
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
const front = (x, y, z = 4) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 40, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('43-23 37th Avenue: double vaults run obliquely behind the low wings', () => {
  assert.ok(index.length < 36000 && position.every(Number.isFinite) && detail.every(Number.isFinite))
  const sx = (spec.ring[9][0] - a[0]) * TILE / 4096, sz = (spec.ring[9][1] - a[1]) * TILE / 4096
  const c = Math.cos(angle), s = Math.sin(angle)
  const roof = (x, d) => top(c * sx + s * sz - d, s * sx - c * sz + x).y - 2.34
  for (const d of [40, 51, 71]) {
    near(roof(20, d), 21.2)
    near(roof(40, d), 17.08)
    near(roof(52, d), 19.66)
  }
  near(roof(51, 84), 12.28)
  near(roof(19, 30), 14.29)
  near(roof(52, 30), 7.48)
  near(roof(10, 12), 7.48)
})

test('west screen alternates singles, triples and ribbons; projecting tower is split', () => {
  const cell = (i, y) => front(12.72 + 33.32 * (i + 0.5) / 27, y)
  for (const [y, pattern] of [[15.94, '0101010'], [14.6, '1110101'], [9.7, '1111011']]) {
    for (let i = 0; i < pattern.length; i++) {
      const pane = pattern[i] === '1'
      const hit = cell(i, y)
      near(hit.z, pane ? 0.11 : 0.24)
      assert.equal(hit.kind > 9.125, pane)
    }
  }
  near(top(50, -2).y, 21.42)
  assert.equal(front(49, 13, 6).kind, 9.375)
  assert.equal(front(50.35, 13, 6).kind, 0)
})

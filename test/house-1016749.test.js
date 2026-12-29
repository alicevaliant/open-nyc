import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1016749.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1016749))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1016749)(m)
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
const top = (x, d) => probe([x, 180, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('41 Madison: tower and lower map wing are not conflated', () => {
  const wing = [...features(tile.building)].find(f => f.id === 2634800372)
  assert.equal(match(wing, wing.loadGeometry(), spec.bin), undefined)
  assert.ok(index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  near(top(10, 4).y, 171.84)
  near(top(11, 18).y, 166.99)
  near(top(16, 37).y, 174.61)
})

test('Madison end: seven fins, split lights, dark belt and crown', () => {
  const pitch = (18.639 - 0.64) / 6
  for (let i = 0; i <= 6; i++) {
    const x = 0.32 + pitch * i
    near(front(x, 89.4).z, 0.34)
    if (i === 6) continue
    near(front(x + pitch / 2, 89.4).z, 0.19)
    for (let j = 0; j < 31; j++) {
      const y = 40.04 + j * 3.94
      assert.equal(front(x + 0.8, y + 2).kind, 9.375)
      assert.equal(front(x + 0.8, y + 0.4).kind, 0)
    }
    assert.equal(front(x + 0.8, 38).kind, 0)
    assert.equal(front(x + 0.8, 169).kind, 0)
  }
})

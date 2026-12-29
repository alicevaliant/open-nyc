import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1017597.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => match(feature, [r], spec.bin))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1017597)(m)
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

test('22 East 40th: packed Madison ribbons, transoms and steps', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length / 3 < 12000)
  for (const x of [2.98, 6.4, 9.75, 13.04, 16.28, 19.43]) {
    for (const side of [-0.4, 0.4]) {
      const window = front(x + side, 42.5)
      assert.equal(window.kind, 9.375)
      near(window.z, 0.065)
    }
    near(front(x, 42.5).z, 0.115)
    near(front(x, 43.7).z, 0.16)
  }
  near(front(6.7, 57.6).z, -3.635)
  near(front(11.79, 85.8).z, -12.485)
  assert.equal(front(2.98, 90), undefined)
})

test('laser steps, low court and offset service spur, not a full-site 156 m slab', () => {
  for (const [x, d, height] of [
    [9, 0.6, 44.4], [11, 2, 51.6], [14, 5, 62], [15, 7, 76.5],
    [15, 10, 83.25], [9, 13.5, 141], [16, 13.5, 150.2], [16, 22, 154.4],
    [16, 38, 83.25], [26, 37, 88.7], [2, 20, 12.75],
  ]) near(top(x, d).y, height)
  assert.equal(top(26, 18), undefined)
  assert.equal(top(10, -1), undefined)
})

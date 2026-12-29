import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1010379.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature && f.loadGeometry().some(r => match(f,[r],spec.bin)))
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1010379))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1010379)(m)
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
const top = (x, d) => probe([x, 100, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('Greenwich Street: narrower end bay, recessed lights and eight ribbons below the retained setback', () => {
  assert.ok(index.length < 36000)
  for (const x of [7.05, 17.6, 28.5, 39.5]) near(front(x, 9.07).z, 0)
  for (const x of [2.4, 10, 21, 33.5, 42.1]) near(front(x, 9.07).kind, 9.375)
  for (const y of [13, 17, 21, 25, 28, 32, 36, 40]) {
    near(front(3, y).kind, 9.375)
    near(front(3, y).z, -0.1)
  }
  near(top(19, 2).y, 41.95)
  assert.ok(Math.max(...points.map(p => p.y)) < 45)
  const upper = [...features(tile.building)].find(f => f.id === 2139099202)
  assert.equal(match(upper, upper.loadGeometry(), spec.bin), undefined)
})

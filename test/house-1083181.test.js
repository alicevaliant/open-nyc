import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1083181.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature &&
  f.loadGeometry().some(r => match(f, [r], spec.bin)))
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1083181))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, spec.bin)(m)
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
const top = (x, d) => probe([x, 115, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)


test('East 42nd: glazed screen behind a splayed entrance, paired roses and a separate portal', () => {
  assert.ok(index.length < 36000)
  assert.ok(position.every(Number.isFinite))
  const screen = front(13.05, 6.1)
  near(screen.z, -3.35)
  near(screen.kind, 9.375)
  near(front(7.34, 5).z, -0.28667)
  for (const x of [4.84, 21.2]) near(front(x + 1.24, 16.85).z, 0.19818)
  near(front(28.65, 3.15).z, 0.13)
  near(front(2.94, 21.4).z, 0.06)
  near(front(1.42, 21.4).z, 0)
})

test('East 42nd: low main deck, narrow raised strip and open notch', () => {
  near(top(10, 11).y, 72.77)
  near(top(21, 42).y, 72.77)
  near(top(27, 22).y, 79.33)
  assert.equal(top(10, 34), undefined)
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1001320.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1001320))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1001320)(m)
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

test('Fulton and Front: both glass runs, curved corner, canopy and split roof', () => {
  assert.ok(index.length / 3 < 12000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (let i = 0; i < 13; i++) {
    const x = (i + 0.5) * 23.55 / 13
    for (const y of [2, 6.5, 10, 14]) near(front(x, y).kind, 9.375)
    near(front(x, 8.7).z, 0)
    near(top(x, -1.5).y, 4.63)
  }
  for (let i = 0; i < 8; i++) {
    near(probe([30, 10, -1.55 - (i + 0.5) * 14.03 / 8], [-1,0,0]).kind, 9.375)
  }
  const turn = front(24.5, 14)
  assert.ok(turn.z < -0.25 && turn.z > -0.45)
  near(turn.kind, 9.375)
  near(top(11, 3).y, 15.65)
  near(top(-3, 12).y, 17.53)
  assert.equal(top(11, 12), undefined)
})

test('only the exact western tile clip is suppressed in Illustrated', () => {
  const clip = studiesFor('4823,6160')
  const west = decode(gunzipSync(readFileSync(new URL('../public/harbor/14-4823-6160.gz', import.meta.url))))
  const f = [...features(west.building)].find(f => f.id === spec.feature)
  const draws = f.loadGeometry().map(r => clip(f, [r], spec.bin)).filter(Boolean)
  assert.equal(draws.length, 1)
  const m = new Batch()
  draws[0](m)
  assert.equal(m.indices.length, 0)
})

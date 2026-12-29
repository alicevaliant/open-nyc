import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1036465.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1036465))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1036465)(m)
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

test('375 Park Avenue replaces the tower, not either rear part', () => {
  assert.ok(index.length > 0 && index.length <= 12000 * 3)
  const others = [...features(tile.building)].filter(f => [1453412582, 2898668492].includes(f.id))
  assert.equal(others.length, 2)
  for (const f of others) assert.equal(match(f, f.loadGeometry(), spec.bin), undefined)
  near(top(15, 1).y, 157.3)
  near(top(15, 13).y, 161.92)
  near(top(15, 20).y, 160.5)
  near(top(15, 32).y, 157.3)
  assert.equal(top(2, 32), undefined)
})

test('375 Park Avenue: fins project beyond the glass and cross the dark crown', () => {
  const bay = Math.hypot(b[0] - a[0], b[1] - a[1]) * TILE / 4096 / 30
  for (const col of [1, 15, 29]) {
    const x = bay * col
    near(front(x, 20.8).z, 0.202)
    near(front(x, 149).z, 0.202)
    const pane = front(x + bay / 2, 20.8)
    near(pane.z, 0.012)
    near(pane.kind, 9.375)
    near(front(x + bay / 2, 22.66).z, 0.055)
    near(front(x + bay / 2, 149).kind, 0)
  }
})

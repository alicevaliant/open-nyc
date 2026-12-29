import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1001280.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1001280))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1001280)(m)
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
const top = (x, d) => probe([x, 120, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('1001280 exact production ring: packed triangle budget and valid geometry', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9)
  }
})

test('Outer podium only: 42.48 m deck; setbacks and higher stack are not replaced', () => {
  near(top(13, 0.44).y, 42.48)
  near(top(16, 0.08).y, 42.89)
  const stack = new Set([3705870182, 3705870202, 3705870172, 3705870192, 3705870122,
    3705870142, 3705870130, 3705870162])
  for (const f of features(tile.building)) {
    if (!stack.has(f.id)) continue
    for (const r of f.loadGeometry()) assert.equal(match(f, [r], spec.bin), undefined)
    stack.delete(f.id)
  }
  assert.equal(stack.size, 0)
  for (const x of [2, 14, 29]) near(front(x, 2).kind, 1.2002410888671875)
  near(probe([40, 2, -4], [-1, 0, 0]).kind, 1.2314910888671875)
})

test('William paired shaft and Fulton doubled bay: glass, mullion, lower relief and projection', () => {
  const { pairs, shaftSills, projection, checks } = spec.fit
  for (const y of shaftSills) for (const c of pairs) for (const dx of [-0.95, 0.95]) {
    near(front(c + dx, y + 0.91).kind, 9.375)
    near(front(c + dx, y + 1.26).z, 0.09)
  }
  const side = d => probe([40, 16.4, -d], [-1, 0, 0])
  near(side(4.62).kind, 0)
  for (const d of [1.95, 4.29, 5, 7.25]) near(side(d).kind, 9.375)
  assert.ok(front(17.29, 9.11).z > 0.4)
  for (const [x, y, d, u, v] of checks) {
    const [i, j, w] = projection.map(([p, q, r, s]) => x*p + y*q + d*r + s)
    assert.ok(Math.hypot(i/w - u, j/w - v) < 8)
  }
})

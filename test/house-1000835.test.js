import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1000835.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1000835))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1000835)(m)
const { position, index, detail } = m.pack()
const [a, b] = spec.ring.slice(5)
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

test('1000835 exact production ring: packed triangle budget and valid geometry', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9)
  }
})

test('roof deck, two upper masses and no extension outside narrow corner', () => {
  near(top(19, 3).y, 61.8)
  near(top(19, 8).y, 65.47)
  near(top(7, 10).y, 69.38)
  assert.equal(top(34, 18), undefined)
})

test('entrance glazing on the prow and six paired axes on Beaver Street', () => {
  const fromEast = (d, y) => probe([43, y, -d], [-1, 0, 0])
  near(fromEast(6.2, 4.9).kind, 9.375)
  assert.ok(fromEast(6.2, 6.96).x > fromEast(6.2, 4.9).x)
  for (const x of spec.fit.bays) {
    for (const offset of [-1.07, 1.07]) {
      const s = x + offset
      const side = probe([38.035 - 0.90294*s + 0.86, 17.5, -10.544 - 0.4298*s - 1.806], [-0.4298, 0, 0.90294])
      near(side.kind, 9.375)
    }
  }
  for (const [x, y, z, u, v] of spec.sources[0].marksPx) {
    const [a, b, w] = spec.fit.projection.map(([i, j, k, t]) => i*x + j*y + k*z + t)
    assert.ok(Math.hypot(a/w - u, b/w - v) < 14)
  }
})

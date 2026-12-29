import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/3001084.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 3001084))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 3001084)(m)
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

test('3001084 mesh limits its frontage projection, and has no collapsed triangles', () => {
  assert.ok(index.length <= 36000)
  for (const p of points) assert.ok(p.z < 0.63 && p.y > -0.7)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9)
  }
})

test('Pacific Street: distinct lower lights, transoms, triple upper sash and stepped portal', () => {
  for (const x of [0.94, 2.39, 3.81]) {
    for (const y of [2.2, 3.8]) assert.equal(front(x + 0.1, y).kind, 9.375)
    assert.equal(front(x, 3.27).kind, 0)
  }
  for (const x of [2.6, 3.8, 4.9]) assert.equal(front(x, 8.5).kind, 9.375)
  assert.equal(front(3.8, 9.26).kind, 9.375)
  for (const [x, depth] of [[4.4, 0.49], [4.56, 0.39], [4.66, 0.29], [4.77, 0.19]])
    near(front(x, 2.45).z, depth)
  assert.ok(front(5.59, 2.45).z < 0.1)
  near(front(5.59, 3.86).z, 0.39)
})

test('Pacific Street: measured ridge follows skewed walls and ends before rear strip', () => {
  for (const d of [2, 13, 27]) {
    const x = 3.82 - 1.33 * d / 28
    const peak = top(x, d).y
    assert.ok(peak > 12.54 && peak < 12.57)
    for (const side of [-1, 1]) assert.ok(Math.abs(top(x + side * 2, d).y - 10.45) < 0.24)
  }
  near(top(3, 29).y, 1.9)
})

test('Pacific Street: project packed controls back to the 500 px reference', () => {
  for (const [u, v, px, py] of [
    [2.18, 5.77, 147, 361], [5.3, 5.77, 261, 343],
    [5.59, 4.1, 268, 420], [5.59, 5.65, 268, 342], [3.65, 12.93, 198, 85],
  ]) {
    const { x, y } = points.find(p => Math.hypot(p.x - u, p.y - v) < 0.002)
    const t = 1 - 0.0353721 * x + 0.0148057 * y
    const dx = (27.8251 * x + 3.4757 * y + 64) / t - px
    const dy = (615 - 20.2291 * x - 34.884 * y) / t - py
    assert.ok(Math.hypot(dx, dy) < 7)
  }
})

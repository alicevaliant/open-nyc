import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1017124.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1017124))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1017124)(m)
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

test('1017124 exact production ring: packed triangle budget and valid geometry', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9)
  }
})

test('Madison: aisle and ridge heights match laser sections, including cross gable', () => {
  for (const [x,d,y] of [[2.5,5,10.82], [18,17.95,11.12], [10.58,29,18.17], [-3,31.34,12.54], [-4,40.2,14.76]])
    assert.ok(Math.abs(top(x,d).y-y)<0.08)
})

test('The identical eastern buffer is hidden only for the exact ring', () => {
  const east = decode(gunzipSync(readFileSync(new URL('../public/harbor/14-4825-6157.gz', import.meta.url))))
  const f = [...features(east.building)].find(f => f.id === 2651492260)
  const match = studiesFor('4825,6157')
  const ring = f.loadGeometry().find(r => match(f, [r], spec.bin))
  const m = new Batch()
  match(f, [ring], spec.bin)(m)
  assert.equal(m.indices.length, 0)
  assert.equal(match(f, [ring.slice(1)], spec.bin), undefined)
})

test('Pointed lights, gabled vestibule and spire follow the two photographed elevations', () => {
  for (const x of [8.72, 9.79, 10.86, 11.93]) near(front(x, 8.95).kind, 9.375)
  const tower = (14.81 + Math.hypot(22, 40) * TILE / 4096) / 2
  near(front(tower, 22.3).kind, 9.375)
  near(front(10, 2).z, 1.68)
  near(top(tower, 3.23).y, 55.6)
  for (const d of [9.48, 15.12, 20.76])
    near(probe([24, 5, -d + 0.55], [-1, 0, 0]).kind, 9.375)
  for (const [x, y, d, u, v] of spec.fit.apices) {
    const [a, b, w] = spec.fit.projection.map(([p, q, r, s]) => x*p + y*q + d*r + s)
    assert.ok(Math.hypot(a/w - u, b/w - v) < 9)
  }
})

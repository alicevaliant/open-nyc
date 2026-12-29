import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1001354.json' with { type: 'json' }

const key = spec.tile.join(',')
const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const select = studiesFor(key)
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => select(feature, [r], spec.bin))
assert.equal(rings.length, 1)
assert.equal(select(feature, rings, 0), undefined)
const m = new Batch()
select(feature, rings, spec.bin)(m)
const { position, index, detail } = m.pack()
const points = []
for (let i = 0; i < position.length; i += 3) {
  points.push(new Vector3(position[i], position[i + 1] + 0.68, position[i + 2]))
}

test('1001354: exact ground part, budget and nondegenerate triangles', () => {
  assert.ok(index.length / 3 <= 12000)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-8)
  }
})

function probe(edge, x, y, depth = null) {
  const [u, v] = spec.ring[edge], [a, b] = spec.ring[(edge + 1) % spec.ring.length]
  const right = new Vector3(a - u, 0, b - v).normalize()
  const out = new Vector3(-right.z, 0, right.x)
  const corner = new Vector3(u * TILE / 4096, y, v * TILE / 4096)
  const start = corner.addScaledVector(right, x).addScaledVector(out, depth == null ? 2 : -depth)
  const ray = new Ray(start, depth == null ? out.negate() : new Vector3(0, -1, 0))
  const p = new Vector3()
  let nearest = Infinity, hit
  for (let i = 0; i < index.length; i += 3) {
    if (!ray.intersectTriangle(points[index[i]], points[index[i + 1]], points[index[i + 2]], false, p)) continue
    const dist = p.distanceTo(start)
    if (dist >= nearest) continue
    nearest = dist
    hit = { kind: detail[3 * index[i] + 2], depth: 2 - dist, height: p.y }
  }
  return hit
}
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.003, `${a} vs ${b}`)

test('Beekman: four + four lights, a raised pier, paired arches and triplets above', () => {
  for (const x of [2.29, 4.25, 6.35, 8.31, 12.39, 14.35, 16.45, 18.41]) {
    near(probe(0, x, 13).depth, 0.044)
    near(probe(0, x, 13).kind, 9.375)
    near(probe(0, x, 26.5).depth, 0.044)
  }
  near(probe(0, 10.31, 17).depth, 0.31)
  near(probe(0, 3.27, 19.2).depth, 0.16)
  near(probe(0, 2.29, 14.8).depth, 0.13)
  for (const x of [2.24, 3.27, 4.3]) near(probe(0, x, 50.6).kind, 9.375)
  for (const x of [4.15, 11.83, 19.37]) near(probe(5, x, 13.2).kind, 9.375)
})

test('Nassau: laser plate, low and high rooftop enclosures and notched rear', () => {
  near(probe(0, 5, 70, 3).height, 58.28)
  near(probe(0, 5, 70, 13).height, 61.32)
  near(probe(0, 11, 70, 13).height, 66.94)
  assert.equal(probe(0, 18, 70, 23), undefined)
})

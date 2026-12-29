import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1000025.json' with { type: 'json' }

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

test('1000025: exact ground part, budget and nondegenerate triangles', () => {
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

test('West wall: two light flanks around six darker bays; close central pair', () => {
  for (const x of [3.45, 7.15, 10.9, 14.55, 18.2, 20.72, 24.4, 28.1, 31.76, 35.38]) {
    for (const y of [59.94, 45.78, 28.08]) {
      const hit = probe(0, x, y)
      near(hit.depth, -0.29)
      near(hit.kind, 9.375)
    }
  }
  near(probe(0, 9.12, 46).depth, 0)
  near(probe(0, 10.12, 46).depth, 0.07)
  near(probe(0, 18.2, 44.75).depth, 0.14)
  near(probe(0, 19.46, 45.78).depth, 0)
  near(probe(0, 24.4, 46.05).depth, -0.2)
})

test('Only the upper west wall changes; street faces and lower wall retain fitted map shaders', () => {
  near(probe(0, 12, 61.65).depth, 0.32)
  near(probe(0, 12, 63.44).depth, 0.51)
  near(probe(0, 15, 70, 2).height, 63.68)
  for (const i of [0, 1, 2, 3]) {
    const hit = probe(i, 16, i === 0 ? 8 : 43)
    near(hit.depth, 0)
    assert.ok(hit.kind > 1 && hit.kind < 2)
  }
})

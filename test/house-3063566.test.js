import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { classifyRings } from '@mapbox/vector-tile'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/3063566.json' with { type: 'json' }

const tile = new URL('../public/harbor/14-4825-6160.gz', import.meta.url)
const layers = decode(gunzipSync(readFileSync(tile)))
const feature = [...features(layers.building)].find((f) => f.id === spec.feature)
const select = studiesFor(spec.tile.join(','))
const rings = classifyRings(feature.loadGeometry()).find((part) => select(feature, part, spec.bin))
const mesh = new Batch()
select(feature, rings, 3063566)(mesh)
const { position, index, detail } = mesh.pack()
const points = []
const [[x0, z0], [x1, z1]] = spec.ring
const span = Math.hypot(x1 - x0, z1 - z0)
const u = (x1 - x0) / span, v = (z1 - z0) / span
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - (x0 * TILE) / 4096
  const z = position[i + 2] - (z0 * TILE) / 4096
  points.push(new Vector3(x * u + z * v, position[i + 1] + 0.73, x * v - z * u))
}

function probe(origin, direction) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...direction))
  const p = new Vector3()
  let nearest = Infinity, hit
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, p)) continue
    const distance = ray.origin.distanceTo(p)
    if (distance >= nearest) continue
    hit = { y: p.y, depth: p.z, kind: detail[a * 3 + 2] }
    nearest = distance
  }
  return hit
}
const front = (x, y) => probe([x, y, -5], [0, 0, 1])
const top = (x, depth) => probe([x, 35, depth], [0, -1, 0])
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 0.002, `${actual} vs ${expected}`)

test('Kings County Savings Bank uses the exact map shell and keeps finite, nondegenerate triangles', () => {
  assert.equal(select(feature, rings, 0), undefined)
  const moved = rings[0].map(({ x, y }) => ({ x: x + 1, y }))
  assert.equal(select(feature, [moved], spec.bin), undefined)
  assert.ok(index.length <= 3 * 12000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})

test('two steep sections meet the inset deck, with a dormer over the entry', () => {
  near(top(8, 13).y, 24.1)
  assert.equal(top(8, 13).kind, 5)
  near(top(4, 0.93).y, 22.01)
  near(top(7.26, 0.19).y, 24.64)
  assert.equal(front(7.26, 21.9).kind, 9.375)
  assert.ok(top(1.22, 13).y > 21.6 && top(1.22, 13).y < 22.4)
})

test('five round heads on Bedford; a projecting hood and two flanking arches on Broadway', () => {
  for (const x of [3.37, 8.81, 13.35, 17.98, 22.7]) {
    const side = probe([-5, 4.92, 25.92 - x], [1, 0, 0])
    assert.equal(side.kind, 9.375)
  }
  for (const x of [2.69, 11.85]) {
    near(front(x, 4.99).depth, 0.152)
    near(front(x + 0.25, 15.8).depth, 0.124)
    assert.equal(front(x, 4.99).kind, 9.375)
  }
  near(front(7.29, 7.47).depth, -1.605)
  near(top(7.28, -1.68).y, 0.119)
  assert.equal(top(7.28, -1.85), undefined)
})

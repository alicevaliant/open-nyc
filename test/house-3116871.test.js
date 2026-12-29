import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { classifyRings } from '@mapbox/vector-tile'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/3116871.json' with { type: 'json' }

const tile = new URL('../public/harbor/14-4826-6163.gz', import.meta.url)
const layers = decode(gunzipSync(readFileSync(tile)))
const feature = [...features(layers.building)].find((f) => f.id === spec.feature)
const select = studiesFor(spec.tile.join(','))
const rings = classifyRings(feature.loadGeometry()).find((part) => select(feature, part, spec.bin))
const mesh = new Batch()
select(feature, rings, 3116871)(mesh)
const { position, index, detail } = mesh.pack()
const points = []
const [[x0, z0], [x1, z1]] = spec.ring
const span = Math.hypot(x1 - x0, z1 - z0)
const u = (x1 - x0) / span, v = (z1 - z0) / span
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - (x0 * TILE) / 4096
  const z = position[i + 2] - (z0 * TILE) / 4096
  points.push(new Vector3(x * u + z * v, position[i + 1] + 0.68, x * v - z * u))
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

test('2273 Church Avenue, Brooklyn uses the exact map shell and keeps finite, nondegenerate triangles', () => {
  assert.equal(select(feature, rings, 0), undefined)
  const moved = rings[0].map(({ x, y }) => ({ x: x + 1, y }))
  assert.equal(select(feature, [moved], spec.bin), undefined)
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})

test('Church Avenue ridge runs across the short front volume; the back steps twice', () => {
  near(top(11, 2.355).y, 9.665)
  near(top(18, 4.71).y, 11.61)
  near(top(5, 7.205).y, 9.575)
  near(top(12, 28).y, 5.62)
  near(top(12, 40).y, 8.7)
  near(top(3, 40).y, 5.62)
  near(top(12, 49).y, 3.99)
  assert.equal(top(0.6, 30), undefined)
})

test('A shutter and grille interrupt the lower row below seven smaller sashes', () => {
  for (const x of [2.71, 5.97, 9.24, 12.55, 15.84, 19.1, 22.31]) {
    near(front(x, 5.78).depth, 0.137)
    assert.equal(front(x, 5.78).kind, 9.375)
    if (x !== 12.55) near(front(x, 1.22).depth, -0.13)
  }
  near(front(12.55, 3.84).depth, -0.33)
  near(front(12.55, 0.25).depth, 0.091)
  near(front(2.71, 3.02).depth, 0.01)
  near(front(14.96, 2.96).depth, -0.91)
  assert.equal(top(10.65, -1), undefined)
})

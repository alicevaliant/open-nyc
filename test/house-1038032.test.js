import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { classifyRings } from '@mapbox/vector-tile'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1038032.json' with { type: 'json' }

const tile = new URL('../public/harbor/14-4825-6157.gz', import.meta.url)
const layers = decode(gunzipSync(readFileSync(tile)))
const feature = [...features(layers.building)].find((f) => f.id === spec.feature)
const select = studiesFor(spec.tile.join(','))
const rings = classifyRings(feature.loadGeometry()).find((part) => select(feature, part, spec.bin))
const mesh = new Batch()
select(feature, rings, 1038032)(mesh)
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
const top = (x, depth) => probe([x, 100, depth], [0, -1, 0])
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 0.002, `${actual} vs ${expected}`)

test('211 East 48th Street uses the exact map shell and keeps finite, nondegenerate triangles', () => {
  assert.equal(select(feature, rings, 0), undefined)
  const moved = rings[0].map(({ x, y }) => ({ x: x + 1, y }))
  assert.equal(select(feature, [moved], spec.bin), undefined)
  assert.ok(index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})

test('211 East 48th: roof slope, distinct raised sections and low rear extension', () => {
  near(top(1.5, 3).y, 13.088)
  near(top(1.5, 14).y, 12.67)
  near(top(3, 3).y, 14.745)
  near(top(3, 8).y, 13.515)
  near(top(3, 11).y, 14.715)
  near(top(3, 17).y, 2.665)
  assert.equal(top(0.65, 17), undefined)
  assert.equal(top(2, 19.6), undefined)
})

test('Upper glass field, paired casements, blue post and sheltered ribbon at 211', () => {
  for (const x of [0.56, 4.49]) {
    near(front(x, 7.51).depth, 0.043)
    assert.equal(front(x, 7.51).kind, 9.375)
  }
  near(front(2.38, 8.39).depth, 0.063)
  near(front(2.38, 10.26).depth, 0.063)
  near(front(2.38, 9.24).depth, 0)
  near(front(0.117, 4.04).depth, -0.094)
  near(front(0.7, 5.45).depth, -1.32)
  near(front(0.7, 4.62).depth, 1.38)
  near(front(2.4, 4.62).depth, 0.13)
})

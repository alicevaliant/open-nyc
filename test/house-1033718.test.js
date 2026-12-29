import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { classifyRings } from '@mapbox/vector-tile'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1033718.json' with { type: 'json' }

const tile = new URL('../public/harbor/14-4825-6155.gz', import.meta.url)
const layers = decode(gunzipSync(readFileSync(tile)))
const feature = [...features(layers.building)].find((f) => f.id === spec.feature)
const select = studiesFor(spec.tile.join(','))
const rings = classifyRings(feature.loadGeometry()).find((part) => select(feature, part, spec.bin))
const mesh = new Batch()
select(feature, rings, 1033718)(mesh)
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
const top = (x, depth) => probe([x, 55, depth], [0, -1, 0])
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 0.002, `${actual} vs ${expected}`)

test('307 West 79th Street: exact map part, finite mesh and only its west tile duplicate suppressed', () => {
  assert.equal(select(feature, rings, 0), undefined)
  const moved = rings[0].map(({ x, y }) => ({ x: x + 1, y }))
  assert.equal(select(feature, [moved], spec.bin), undefined)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length / 3 <= 12000)
  for (let i = 0; i < index.length; i += 3) {
    const t = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(t.getArea() > 0)
  }
  const west = new URL('../public/harbor/14-4824-6155.gz', import.meta.url)
  const layer = decode(gunzipSync(readFileSync(west))).building
  const copy = [...features(layer)].find(f => f.id === 2708982032)
  const match = studiesFor('4824,6155')
  const clip = classifyRings(copy.loadGeometry()).find(r => match(copy, r, spec.bin))
  const empty = new Batch()
  match(copy, clip, spec.bin)(empty)
  assert.equal(empty.indices.length, 0)
  assert.equal(match(copy, clip, 0), undefined)
})

test('West 79th: gated arch between paired wings, open light court and stepped rear roof', () => {
  near(front(15.01, 1.7).depth, 0.095)
  near(front(15.01, 4.94).depth, 0.35)
  near(front(15.01, 6.49).depth, -0.552)
  near(front(11.52, 0.72).depth, -1.2)
  near(front(9.27, 4.31).depth, 0.086)
  near(front(9.27, 10.48).depth, -0.134)
  near(top(4, 6).y, 32.7)
  near(top(25, 6).y, 32.73)
  near(top(15, 7).y, 3.84)
  near(top(12, 23).y, 35.93)
  near(top(15, 19).y, 40.08)
})

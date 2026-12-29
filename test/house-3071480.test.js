import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { classifyRings } from '@mapbox/vector-tile'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/3071480.json' with { type: 'json' }

const tile = new URL('../public/harbor/14-4827-6160.gz', import.meta.url)
const layers = decode(gunzipSync(readFileSync(tile)))
const feature = [...features(layers.building)].find((f) => f.id === spec.feature)
const select = studiesFor(spec.tile.join(','))
const rings = classifyRings(feature.loadGeometry()).find((part) => select(feature, part, spec.bin))
const mesh = new Batch()
select(feature, rings, 3071480)(mesh)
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

test('179 Moore Street: exact map part, finite mesh and only its west tile duplicate suppressed', () => {
  assert.equal(select(feature, rings, 0), undefined)
  const moved = rings[0].map(({ x, y }) => ({ x: x + 1, y }))
  assert.equal(select(feature, [moved], spec.bin), undefined)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length / 3 <= 12000)
  for (let i = 0; i < index.length; i += 3) {
    const t = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(t.getArea() > 0)
  }
  const west = new URL('../public/harbor/14-4826-6160.gz', import.meta.url)
  const layer = decode(gunzipSync(readFileSync(west))).building
  const copy = [...features(layer)].find(f => f.id === 2411593170)
  const match = studiesFor('4826,6160')
  const clip = classifyRings(copy.loadGeometry()).find(r => match(copy, r, spec.bin))
  const empty = new Batch()
  match(copy, clip, spec.bin)(empty)
  assert.equal(empty.indices.length, 0)
  assert.equal(match(copy, clip, 0), undefined)
})

test('Moore: low grilles, divided upper light, gate and stepped roofs', () => {
  near(front(8.63, 0.35).depth, -0.014)
  near(front(8.03, 2.83).depth, 0.14)
  assert.equal(front(8.03, 2.83).kind, 9.25)
  near(front(8.29, 2.83).depth, 0.073)
  near(front(11.66, 0.77).depth, 0.228)
  near(front(11.66, 1.01).depth, 0.082)
  near(front(11.66, 4.39).depth, -0.265)
  near(top(1, 2).y, 15.73)
  near(top(14, 7).y, 12.63)
  near(top(17, 25).y, 7.66)
  near(top(5, 25).y, 8.89)
  assert.equal(top(19, 20), undefined)
})

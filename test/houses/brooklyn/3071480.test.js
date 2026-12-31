import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseTile, inwardPoints, assertTriangleAreas } from '../../../support/house-mesh.js'
import { classifyRings } from '@mapbox/vector-tile'
import { Ray, Vector3 } from 'three'
import { Batch, features } from '../../../src/tiles.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/3071480.json' with { type: 'json' }

const layers = loadHouseTile('4827-6160')
const feature = [...features(layers.building)].find((f) => f.id === spec.feature)
const select = studiesFor(spec.tile.join(','))
const rings = classifyRings(feature.loadGeometry()).find((part) => select(feature, part, spec.bin))
const mesh = new Batch()
select(feature, rings, 3071480)(mesh)
const { position, index, detail } = mesh.pack()
const points = inwardPoints(position, spec.ring)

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
  assertTriangleAreas(points, index, 0)
  const layer = loadHouseTile('4826-6160').building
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

test('Moore: the narrower gate sits behind stepped plinths and a full-width arched light', () => {
  for (const x of [11.14, 12.24]) {
    near(front(x, 1.34).depth, -0.18)
    near(front(x, 1.75).depth, -0.072)
    assert.equal(front(x, 2.98).kind, 9.25)
  }
  near(front(12.72, 1.90).depth, -0.094)
  near(front(11.69, 1.083).depth, 0.106)
  near(front(11.69, 2.12).depth, 0.106)
  near(front(11.69, 2.04).depth, 0.228)
  for (const x of [11.40, 11.98]) near(front(x, 3.61).depth, 0.106)
  near(front(12.265, 2.89).depth, 0.106)
})

test('Moore: shared west guard opening and full-width transom above the paired sashes', () => {
  near(front(4.64, 0.38).depth, 0.075)
  for (const x of [4.39, 5.48]) assert.equal(front(x, 0.38).kind, 9.25)
  near(front(5.80, 0.38).depth, 0)
  near(front(7.71, 2.85).depth, 0.08)
  for (const y of [3.09, 3.84]) near(front(8.03, y).depth, 0.061)
  assert.equal(front(8.29, 4.12).kind, 9.25)
})

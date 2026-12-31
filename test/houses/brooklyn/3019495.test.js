import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseTile, inwardPoints, assertTriangleAreas } from '../../../support/house-mesh.js'
import { classifyRings } from '@mapbox/vector-tile'
import { Ray, Vector3 } from 'three'
import { Batch, features } from '../../../src/tiles.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/3019495.json' with { type: 'json' }

const layers = loadHouseTile('4825-6162')
const feature = [...features(layers.building)].find((f) => f.id === spec.feature)
const select = studiesFor(spec.tile.join(','))
const rings = classifyRings(feature.loadGeometry()).find((part) => select(feature, part, spec.bin))
const mesh = new Batch()
select(feature, rings, 3019495)(mesh)
const { position, index, detail } = mesh.pack()
const points = inwardPoints(position, spec.ring)

function probe(origin, direction, frame = points) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...direction))
  const p = new Vector3()
  let nearest = Infinity, hit
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(frame[a], frame[b], frame[c], false, p)) continue
    const distance = ray.origin.distanceTo(p)
    if (distance >= nearest) continue
    hit = { y: p.y, depth: p.z, kind: detail[a * 3 + 2] }
    nearest = distance
  }
  return hit
}
const front = (x, y) => probe([x, y, -5], [0, 0, 1])
const top = (x, depth) => probe([x, 65, depth], [0, -1, 0])
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 0.002, `${actual} vs ${expected}`)

test('Brooklyn Conservatory of Music uses the exact map shell and keeps finite, nondegenerate triangles', () => {
  assert.equal(select(feature, rings, 0), undefined)
  const moved = rings[0].map(({ x, y }) => ({ x: x + 1, y }))
  assert.equal(select(feature, [moved], spec.bin), undefined)
  assert.ok(index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})

test('Seventh Avenue: vestibule and stair below paired arched lights and gable', () => {
  for (const x of [6.36, 7.49]) assert.equal(front(x, 10.65).kind, 9.375)
  near(front(6.925, 10.65).depth, -0.187)
  near(front(6.6, 3.2).depth, -0.27)
  near(front(7.05, 13.5).depth, -0.148)
  near(top(7, -1.65).y, 1.46 * 8 / 9)
  near(top(7, -3.6).y, 1.46 / 9)
})

test('Recess under the cresting and a continuous field beneath the Seventh Avenue pair', () => {
  const corner = inwardPoints(position, [spec.ring.at(-1), spec.ring[0]])
  const cut = (x, y) => probe([x, y, -2], [0, 0, 1], corner)
  for (const y of [2.4, 4.1]) {
    const pane = cut(1.72, y)
    assert.equal(pane.kind, 9.375)
    near(pane.depth, 0.1)
  }
  near(cut(1.72, 3.32).depth, 0.065)
  near(cut(2.16, 4.1).depth, -0.12)
  near(cut(2.75, 4.1).depth, 0)
  near(cut(2.16, 5.5).depth, -0.31)
  for (const x of [6.36, 6.925, 7.49]) {
    near(front(x, 9.35).depth, -0.408)
    near(front(x, 8.94).depth, -0.216)
  }
})

test('Shallow upper crossfall behind the steeper skirt', () => {
  near(top(4.4, 8).y, 15.58)
  near(top(0.1, 8).y, 15.22 + 0.36 * 0.92 / 5.22)
  near(top(4.3, 1).y, (12.74 + 15.22) / 2)
  near(top(8, 9).y, 15.58 + 0.87 * 3.6 / 4.708)
})

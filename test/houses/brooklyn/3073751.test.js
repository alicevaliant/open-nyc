import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseTile, inwardPoints, assertTriangleAreas } from '../../../support/house-mesh.js'
import { classifyRings } from '@mapbox/vector-tile'
import { Ray, Vector3 } from 'three'
import { Batch, features } from '../../../src/tiles.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/3073751.json' with { type: 'json' }

const layers = loadHouseTile('4827-6161')
const feature = [...features(layers.building)].find((f) => f.id === spec.feature)
const select = studiesFor(spec.tile.join(','))
const rings = classifyRings(feature.loadGeometry()).find((part) => select(feature, part, spec.bin))
const mesh = new Batch()
select(feature, rings, 3073751)(mesh)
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
    hit = { x: p.x, y: p.y, depth: p.z, kind: detail[a * 3 + 2] }
    nearest = distance
  }
  return hit
}
const front = (x, y) => probe([x, y, -5], [0, 0, 1])
const top = (x, depth) => probe([x, 35, depth], [0, -1, 0])
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 0.002, `${actual} vs ${expected}`)

test('DeKalb Library uses the exact map shell and keeps finite, nondegenerate triangles', () => {
  assert.equal(select(feature, rings, 0), undefined)
  const moved = rings[0].map(({ x, y }) => ({ x: x + 1, y }))
  assert.equal(select(feature, [moved], spec.bin), undefined)
  assert.ok(index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})

test('DeKalb: two deeply set grid windows, projecting entrance, circular relief and steps', () => {
  for (const x of [3.76, 22.5]) {
    near(front(x, 5.51).depth, 0.183)
    assert.equal(front(x, 5.51).kind, 9.375)
  }
  near(front(13.13, 5.51).depth, -0.257)
  near(front(13.67, 2.51).depth, -0.385)
  near(front(17.76, 6.88).depth, -0.65)
  near(top(13.5, -2.1).y, 1.82)
  near(top(13.5, -5.25).y, 0.84)
})

test('Bushwick windows: three central lights, two sidelights and a heavy transom', () => {
  for (const x of [3.9, 22.62]) {
    for (const dx of [-0.86, -0.41, 0, 0.41, 0.86]) {
      assert.equal(front(x + dx, 5.53).kind, 9.375)
      assert.equal(front(x + dx, 6.36).kind, 9.375)
    }
    for (const side of [-1, 1]) {
      near(front(x + side * 0.61, 5.53).depth, 0.035)
      near(front(x + side * 0.203, 5.53).depth, 0.157)
    }
    near(front(x, 5.82).depth, 0.051)
  }
})

test('DeKalb return: the slot under the roundel is cut behind the brick and stone sill', () => {
  const cut = y => probe([30, y, 2.28], [-1, 0, 0]).x
  near(cut(5.9) - cut(4), 0.4)
  near(cut(3.06) - cut(4), 0.485)
})

test('hip drops in four directions; stack, faceted bay and low tail remain separate', () => {
  near(top(13.2, 8.986).y, 13.987)
  near(top(12, 3).y, 10.918)
  near(top(12, 14.972).y, 10.918)
  near(top(3, 8).y, 11.193)
  near(top(23.446, 8).y, 11.193)
  near(top(26, 9.15).y, 14.7)
  near(top(13.2, 18.85).y, 11.1)
  near(top(13.2, 23.15).y, 2.285)
  assert.equal(top(16.5, 22.35), undefined)
})

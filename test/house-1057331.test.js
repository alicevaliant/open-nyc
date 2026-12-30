import test from 'node:test'
import assert from 'node:assert/strict'
import { inwardPoints, assertTriangleAreas } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { classifyRings } from '@mapbox/vector-tile'
import { Ray, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1057331.json' with { type: 'json' }

const tile = new URL('../public/harbor/14-4825-6154.gz', import.meta.url)
const layers = decode(gunzipSync(readFileSync(tile)))
const feature = [...features(layers.building)].find((f) => f.id === spec.feature)
const select = studiesFor(spec.tile.join(','))
const rings = classifyRings(feature.loadGeometry()).find((part) => select(feature, part, spec.bin))
const mesh = new Batch()
select(feature, rings, 1057331)(mesh)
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
const top = (x, depth) => probe([x, 100, depth], [0, -1, 0])
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 0.002, `${actual} vs ${expected}`)

test('610 West 112th Street uses the exact map shell and keeps finite, nondegenerate triangles', () => {
  assert.equal(select(feature, rings, 0), undefined)
  const moved = rings[0].map(({ x, y }) => ({ x: x + 1, y }))
  assert.equal(select(feature, [moved], spec.bin), undefined)
  assert.ok(index.length <= 3 * 12000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})

test('lower street terrace, set back upper floor, high ends and low rear', () => {
  near(top(17, 3).y, 25.645)
  near(top(17, 14).y, 37.245)
  near(top(-2, 14).y, 41.085)
  near(top(46, 14).y, 41.685)
  near(top(17, 25).y, 4.065)
  near(top(-2, 25).y, 11.14)
  near(top(46, 25).y, 6.575)
  assert.equal(top(-2, 3), undefined)
})

test('five recessed ribbons per floor and the deeper entry under bay two', () => {
  for (let bay = 0; bay < 5; bay++) {
    const x = 4.5 + 8.5 * bay
    const glass = front(x, 12.15)
    near(glass.depth, 0.46)
    assert.equal(glass.kind, 9.375)
    near(front(x, 10.42).depth, 0)
  }
  near(front(14.2, 1.4).depth, 1.24)
  near(front(13, 3).depth, -3.67)
  near(top(13.795, -2).y, 3.76)
  assert.equal(top(6, -2), undefined)
})

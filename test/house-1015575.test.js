import test from 'node:test'
import assert from 'node:assert/strict'
import { inwardPoints, assertTriangleAreas } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { classifyRings } from '@mapbox/vector-tile'
import { Ray, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1015575.json' with { type: 'json' }

const tile = new URL('../public/harbor/14-4824-6158.gz', import.meta.url)
const layers = decode(gunzipSync(readFileSync(tile)))
const feature = [...features(layers.building)].find((f) => f.id === spec.feature)
const select = studiesFor(spec.tile.join(','))
const rings = classifyRings(feature.loadGeometry()).find((part) => select(feature, part, spec.bin))
const mesh = new Batch()
select(feature, rings, 1015575)(mesh)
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

test('71 West 23rd Street uses the exact map shell and keeps finite, nondegenerate triangles', () => {
  assert.equal(select(feature, rings, 0), undefined)
  const moved = rings[0].map(({ x, y }) => ({ x: x + 1, y }))
  assert.equal(select(feature, [moved], spec.bin), undefined)
  assert.ok(index.length <= 3 * 12000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})

test('West 24th and West 23rd roof plates and the open court between', () => {
  near(top(7, 4).y, 79.25)
  near(top(11, 26).y, 87.1)
  near(top(28, 49).y, 78.79)
  near(top(28, 39).y, 84.39)
  assert.equal(top(32, 33), undefined)
})

test('north elevation has six glazed openings across, an inset brick field and projecting cornices', () => {
  for (const x of [3, 8, 11.7, 14.6, 18.4, 23.3]) assert.equal(front(x, 33.2).kind, 9.375)
  near(front(3, 35.8).depth, -0.26)
  near(front(13.2, 21.99).depth, -1.23)
  near(front(13.2, 74.65).depth, -1.59)
  for (const x of [8.2, 13.5, 18.5]) assert.equal(front(x, 65).kind, 9.375)
})

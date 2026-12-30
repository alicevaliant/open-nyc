import test from 'node:test'
import assert from 'node:assert/strict'
import { inwardPoints, assertTriangleAreas } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { classifyRings } from '@mapbox/vector-tile'
import { Ray, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1008002.json' with { type: 'json' }

const tile = new URL('../public/harbor/14-4824-6159.gz', import.meta.url)
const layers = decode(gunzipSync(readFileSync(tile)))
const feature = [...features(layers.building)].find((f) => f.id === spec.feature)
const select = studiesFor(spec.tile.join(','))
const rings = classifyRings(feature.loadGeometry()).find((part) => select(feature, part, spec.bin))
const mesh = new Batch()
select(feature, rings, 1008002)(mesh)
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
const top = (x, depth) => probe([x, 35, depth], [0, -1, 0])
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 0.002, `${actual} vs ${expected}`)

test('109 Prince Street uses the exact map shell and keeps finite, nondegenerate triangles', () => {
  assert.equal(select(feature, rings, 0), undefined)
  const moved = rings[0].map(({ x, y }) => ({ x: x + 1, y }))
  assert.equal(select(feature, [moved], spec.bin), undefined)
  assert.ok(index.length <= 3 * 12000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})

test('Prince and Greene openings stay recessed while the reviewed Prince shop keeps its wall plane', () => {
  for (const x of [2.89,5.08,7.6,10.04,12.22]) {
    near(front(x+0.24, 12.01).depth, 0.173)
    assert.equal(front(x+0.24, 12.01).kind, 9.375)
  }
  for (const x of [1.44,4.1,6.79,10.29,12.9,15.82,19.1,21.81,24.41]) {
    const hit = probe([18, 16.17, 2.47+x+0.24], [-1, 0, 0])
    assert.equal(hit.kind, 9.375)
  }
  for (const x of [0.63,4.36,8.09]) {
    for (const y of [1.2,3.8,4.34]) near(front(x,y).depth, 0)
  }
  const entry = probe([16.3,2.1,-0.2],[-0.75,0,0.66])
  assert.equal(entry.kind, 9.25)
})

test('low main deck, raised rear blocks and pediment stay distinct', () => {
  near(top(6.8, 5.9).y, 23.97)
  near(top(5, 18.3).y, 27.4)
  near(top(9, 25).y, 27.43)
  near(top(14, 26.1).y, 26.53)
  near(top(15.8, 2.47+13.045).y, 26.105)
  assert.equal(top(1.5, 28.6), undefined)
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseTile, inwardPoints, meshProbe, assertTriangleAreas } from '../../../support/house-mesh.js'
import { classifyRings } from '@mapbox/vector-tile'
import { Ray, Vector3 } from 'three'
import { Batch, features } from '../../../src/tiles.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/3071366.json' with { type: 'json' }

const layers = loadHouseTile('4826-6160')
const feature = [...features(layers.building)].find((f) => f.id === spec.feature)
const select = studiesFor(spec.tile.join(','))
const rings = classifyRings(feature.loadGeometry()).find((part) => select(feature, part, spec.bin))
const mesh = new Batch()
select(feature, rings, 3071366)(mesh)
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

test('Bushwick–Boerum Substation uses the exact map shell and keeps finite, nondegenerate triangles', () => {
  assert.equal(select(feature, rings, 0), undefined)
  const moved = rings[0].map(({ x, y }) => ({ x: x + 1, y }))
  assert.equal(select(feature, [moved], spec.bin), undefined)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})

test('Boerum front: two tall banks flank a grille, a transom and a rolling door', () => {
  for (const [x, y] of [[1.84, 5.85], [11.09, 5.85], [6.68, 7.25], [1.84, 9.67], [6.68, 9.67], [11.09, 9.67]]) {
    near(front(x, y).depth, 0.219)
    assert.equal(front(x, y).kind, 9.25)
  }
  near(front(5.72, 4.083).depth, 0.297)
  for (const x of [3.4, 9.52]) near(front(x, 4.788).depth, -0.416)
  near(front(6.49, 8.62).depth, -0.187)
  near(front(6.49, 11.783).depth, -0.622)
  for (const x of [2.012, 10.943]) assert.ok(front(x, 12.9).depth < -0.19)
})

test('three proud dividers split both transoms into four groups of four lights', () => {
  for (const y of [7.33, 9.75]) {
    const pitch = (8.769 - 4.236) / 16
    for (let i = 1; i < 16; i++) {
      const x = 4.236 + i * pitch
      near(front(x, y).depth, i % 4 === 0 ? 0.16 : 0.204)
      near(front(x + pitch / 2, y).depth, 0.219)
    }
  }
  for (const x of [1.84, 11.09]) near(front(x, 6.65).depth, 0.16)
})

test('the steel curtain folds behind the track between neighboring slats', () => {
  near(front(6.12, 4.04).depth, 0.297)
  near(front(6.12, 4.135).depth, 0.31)
  near(front(6.12, 4.18).depth, 0.297)
  near(front(4.3, 4.135).depth, 0.123)
})

test('both yard openings sit behind brick jambs and have a single upright between the panels', () => {
  const west = meshProbe(inwardPoints(position, spec.ring.slice(1)), index, detail)
  const recess = (x, y) => west([x, y, -1], [0, 0, 1]).z
  for (const x of [12.302, 17.544]) {
    for (const dir of [-1, 1]) {
      near(recess(x + dir * 0.48, 4.42), 0.208)
      near(recess(x + dir, 4.42), 0)
    }
    near(recess(x, 4.42), 0.104)
    near(recess(x, 5.33), -0.112)
    near(recess(x, 3.51), -0.149)
  }
})

test('single low deck with four separate rises behind the peaked parapet', () => {
  near(top(6.5, 0.07).y, 13.615)
  near(top(6.5, 9).y, 11.97)
  near(top(6.5, 16).y, 11.97)
  near(top(2.89, 8.54).y, 13.47)
  near(top(2.89, 13.54).y, 13.46)
  near(top(9.56, 8.54).y, 13.69)
  near(top(9.56, 13.54).y, 13.71)
  near(top(12.61, 15).y, 13.04)
  assert.equal(top(13.27, 14), undefined)
  assert.equal(top(6.5, -0.69), undefined)
})

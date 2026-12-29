import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { draw } from '../src/house-3002221.js'
import spec from '../surveys/3002221.json' with { type: 'json' }

const mesh = new Batch()
draw(mesh, spec)
const { position, index, detail } = mesh.pack()
const points = []
// West to east along the actual tile edge; depth increases to the rear.
const span = Math.hypot(28, 5)
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - (1749 * TILE) / 4096
  const z = position[i + 2] - (5114 * TILE) / 4096
  points.push(new Vector3((28 * x + 5 * z) / span, position[i + 1] + 0.68, (5 * x - 28 * z) / span))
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
    hit = { x: p.x, y: p.y, depth: p.z, kind: detail[a * 3 + 2] }
    nearest = distance
  }
  return hit
}
const front = (x, y) => probe([x, y, -5], [0, 0, 1])
const top = (x, depth, y = 22) => probe([x, y, depth], [0, -1, 0])
const near = (actual, expected, tolerance = 0.001) =>
  assert.ok(Math.abs(actual - expected) < tolerance, `${actual} vs ${expected}`)

test('129 Joralemon occupies the entire ten-corner part on the south front of the block', () => {
  assert.equal(spec.bin, 3002221)
  assert.deepEqual(spec.tile, [4824, 6161])
  const path = new URL('../public/harbor/14-4824-6161.gz', import.meta.url)
  const layers = decode(gunzipSync(readFileSync(path)))
  const part = [...features(layers.building)].find((f) => f.id === 2418209780)
  assert.equal(part.id, spec.feature)
  const ring = part.loadGeometry().find((r) => r.some((p) => p.x === 1749 && p.y + 4096 === 5114))
  assert.equal(ring.length, 11)
  const reverse = ring.slice(0, -1).reverse().map(({ x, y }) => [x, y + 4096])
  const start = reverse.findIndex(([x, y]) => x === 1749 && y === 5114)
  assert.deepEqual(spec.ring, [...reverse.slice(start), ...reverse.slice(0, start)])
})

test('street gable merges into a wide crest, and the west jog and narrower rear follow the map', () => {
  for (const [x, d, height] of [
    [6.45, 0.32, 16.4], [4, 1, 13.65], [6.6, 4.7, 16.4], [8, 8.3, 16.39],
    [2.6, 8.3, 13.61], [11.3, 6, 12.79], [-0.45, 10.02, 13.49],
    [5, 15.2, 14.67], [5, 17.56, 14.72], [5, 22.8, 11.41],
  ]) {
    const hit = top(x, d)
    near(hit.y, height, 0.03)
    assert.equal(hit.kind, 5)
  }
  for (const [x, d] of [[-0.45, 5.82], [0.12, 17], [10.6, 18.02]]) assert.equal(top(x, d), undefined)
  near(top(1, 5.75).y, 16.85)
  near(top(12.1, 1.66).y, 16.85)
})

test('separate arches, three balcony lights and attic are real reveals, not applied panes', () => {
  for (const [x, y] of [[2.13, 7.18], [5.8, 7.21], [7.12, 7.16], [10.63, 7.68],
    [5.27, 9.77], [6.33, 10.34], [7.52, 10.36]]) {
    const hit = front(x, y)
    near(hit.depth, 0.21)
    assert.ok(hit.kind === 9.375 || hit.kind === 9.25)
  }
  assert.equal(front(6.44, 7.05).kind, 0, 'shared pier between the pair')
  near(front(6.45, 9.72).depth, -1.436)
  near(front(6.55, 9.72).depth, 0.21)
  for (const y of [11.35, 13.77]) {
    near(front(6.67, y).depth, -0.3)
    assert.equal(front(6.67, y).kind, 9.375)
  }
  near(front(6.58, 15.31).depth, -0.51)
  assert.ok(front(6.22, 3.4).depth > 0.25)
})

test('the west room projects below the sill with a second opening in its return', () => {
  near(front(1.69, 3.08).depth, -2.21)
  near(probe([4.25, 3.29, -1.3], [-1, 0, 0]).x, 3.455)
  near(front(3.36, 5.91).depth, -2.42)
  assert.ok(front(2.59, 5.91).depth > -0.05, 'pierced parapet')
  near(top(1.4, -1.04, 7).y, 5.56)
  for (let i = 0; i < 10; i++) near(top(6.39, -0.5 - i * 0.266, 2.5).y, 1.78 - 0.178 * i)
})

test('bounded triangles and a clear footway beyond the stair', () => {
  assert.ok(index.length / 3 < 12000 && detail.every(Number.isFinite))
  for (const { x, y, z } of points) {
    assert.ok(x > -1.28 && x < 13.01 && y > -0.61 && y < 16.86 && z > -3.09 && z < 23.32)
    if (z < -2.53) assert.ok(y < 1.41)
    if (z > 15.51) assert.ok(x > 1.81 && x < 8.84)
  }
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9)
  }
})

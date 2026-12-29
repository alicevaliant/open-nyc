import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { BufferAttribute, BufferGeometry, Ray, Triangle, Vector3 } from 'three'
import { Batch, buildLayers, decode } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { applySelection } from '../src/block.js'
import { streetTree } from '../src/blocks.js'
import { partition } from '../src/districts.js'
import { studiesFor } from '../src/study.js'
import { footprintIndex, tileMatcher } from '../src/records.js'
import { draw } from '../src/woodrow.js'
import spec from '../surveys/5079725.json' with { type: 'json' }

test('the clipped western triangle disappears only in Illustrated, without drawing a second church', () => {
  const read = (path) => gunzipSync(readFileSync(new URL(`../public/${path}.gz`, import.meta.url)))
  const layers = decode(read('harbor/14-4814-6170'))
  const { cells } = footprintIndex(JSON.parse(read('records/nyc')))
  const study = studiesFor('4814,6170')
  const batches = buildLayers(layers, 4814, 6170, tileMatcher(cells, 4814, 6170), null, null, { study })
  assert.equal(batches.flatMap((b) => b.studies ?? []).length, 1)
  const batch = batches.find((b) => b.studies)
  partition(batch, -10 * TILE, 10 * TILE)
  const { buildings, index, studies } = batch
  const [{ slot, count }] = studies
  const [, , first, end, bin] = buildings.slice(slot, slot + 5)
  assert.equal(bin, 5079725)
  assert.ok(count > 0 && count === end - first)
  const g = new BufferGeometry()
  g.setIndex(new BufferAttribute(index, 1))
  g.userData = { buildings, studies }
  const original = index.slice()
  applySelection(g, null, null, true)
  assert.deepEqual(index, original.slice().fill(0, first, end))
  applySelection(g, null, null, false)
  assert.deepEqual(index, original)

  const f = { id: spec.feature, extent: 4096 }
  const ring = [[4160, 1031], [4145, 993], [4160, 987], [4160, 1031]].map(([x, y]) => ({ x, y }))
  assert.equal(typeof study(f, [ring], spec.bin), 'function')
  assert.equal(study(f, [ring], 5079726), undefined)
  assert.equal(study(f, [ring, ring], spec.bin), undefined)
  ring[1].x++
  assert.equal(study(f, [ring], spec.bin), undefined)
})

test('Woodrow changes one crown radius, not the trunk or its neighbors', () => {
  const x = Math.fround(-16639.27), z = Math.fround(18997.213)
  const tree = streetTree('4815,6170', x, -1.78, z, 15.93)
  assert.deepEqual(tree, { x, y: -1.78, z, height: 15.93, spread: 0.54 })
  assert.equal(streetTree('4815,6170', x + 1, -1.78, z, 15.93).spread, undefined)
})

const batch = new Batch()
draw(batch, spec)
const { position, index } = batch.pack()
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] + (36798 * TILE) / 4096, z = position[i + 2] - (41996 * TILE) / 4096
  const n = Math.hypot(29, 12)
  points.push(new Vector3((29 * x - 12 * z) / n, position[i + 1] + 0.9, (-12 * x - 29 * z) / n))
}
function hit(origin, direction) {
  const ray = new Ray(origin, direction), p = new Vector3()
  let nearest = Infinity
  for (let i = 0; i < index.length; i += 3) {
    const a = points[index[i]], b = points[index[i + 1]], c = points[index[i + 2]]
    if (ray.intersectTriangle(a, b, c, false, p)) nearest = Math.min(nearest, origin.distanceTo(p))
  }
  return ray.at(nearest, p)
}
const front = (x, y) => hit(new Vector3(x, y, -6), new Vector3(0, 0, 1)).z
const top = (x, d) => hit(new Vector3(x, 30, d), new Vector3(0, -1, 0)).y

test('four shafts stand clear of the double doors, with an open stair and no lawn covering the path', () => {
  for (const x of [0.238, 4.72, 9.16, 13.56]) assert.ok(Math.abs(front(x, 3)) < 0.05)
  for (const x of [3.25, 10.98]) assert.ok(front(x, 3) > 3.36 && front(x, 3) < 3.45)
  assert.ok(front(6.9, 3) > 3.18 && front(6.9, 3) < 3.26)
  assert.ok(Math.abs(top(6.9, -1) - 0.316) < 0.005)
  assert.equal(top(6.9, -2), -Infinity)
  assert.ok(top(3, -2) > -0.45)
})

test('the ridge, louver openings, upper cap and cross are independent of the map height', () => {
  for (const x of [1.1, 6.9, 12.8]) {
    const measured = Math.min(7.853 + 0.464 * x - 0.1, 14.219 - 0.469 * x + 0.08)
    assert.ok(Math.abs(top(x, 10) - measured) < 0.17)
  }
  for (const x of [5.5, 6.89, 8.28]) {
    assert.ok(front(x, 13.08) > 0.08 && front(x, 13.08) < 0.17)
    assert.ok(front(x + 0.65, 13.08) < 0.05)
  }
  assert.ok(top(5.9, 2.2) > 18.5 && top(5.9, 2.2) < 19.1)
  assert.ok(Math.abs(top(6.89, 2.42) - 26.04) < 0.01)
})

test('no collapsed or outlying triangles after packing at Staten Island coordinates', () => {
  for (const { x, y, z } of points) {
    assert.ok(x > -1.83 && x < 15.52 && z > -4.47 && z < 21.33 && y > -1.14 && y < 26.05)
    if (z < -1.14) assert.ok(y < 0)
  }
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})

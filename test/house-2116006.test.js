import test from 'node:test'
import assert from 'node:assert/strict'
import { BufferGeometry, BufferAttribute, Ray, Triangle, Vector3 } from 'three'
import { existsSync, readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { classifyRings } from '@mapbox/vector-tile'
import { TILE } from '../src/geo.js'
import { footprintIndex, tileMatcher } from '../src/records.js'
import { partition } from '../src/districts.js'
import { applySelection } from '../src/block.js'
import { Batch, buildLayers, decode } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import { draw } from '../src/house-2116006.js'
import spec from '../surveys/2116006.json' with { type: 'json' }

const batch = new Batch()
draw(batch, spec)
const { position, index, detail } = batch.pack()
const [[x0, z0], [x1, z1]] = spec.ring
const span = Math.hypot(x1 - x0, z1 - z0), u = (x1 - x0) / span, v = (z1 - z0) / span
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - x0 * TILE / 4096, z = position[i + 2] - z0 * TILE / 4096
  points.push(new Vector3(u * x + v * z, position[i + 1] + 0.68, u * z - v * x))
}

function probe(origin, dir) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...dir)), p = new Vector3()
  let distance = Infinity, hit
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, p)) continue
    const d = ray.origin.distanceToSquared(p)
    if (d < distance) {
      distance = d
      hit = { y: p.y, z: p.z, kind: detail[3 * a + 2] }
    }
  }
  return hit
}
const front = (x, y) => probe([x, y, 6], [0, 0, -1])
const above = (x, d) => probe([x, 45, -d], [0, -1, 0])
const near = (v, expected) => assert.ok(Math.abs(v - expected) < 0.003, `${v} vs ${expected}`)

test('Bronx Library Center: only the exact street polygon selects the illustrated mesh', () => {
  const key = spec.tile.join('-'), study = studiesFor(spec.tile.join(','))
  const file = new URL(`../public/harbor/14-${key}.gz`, import.meta.url)
  const { building } = decode(gunzipSync(readFileSync(file)))
  let matches = 0
  for (let i = 0; i < building.length; i++) {
    const f = building.feature(i)
    if (f.id !== spec.feature) continue
    for (const rings of classifyRings(f.loadGeometry())) {
      if (!study(f, rings, spec.bin)) continue
      matches++
      assert.equal(study(f, rings, 0), undefined)
      rings[0][1].x++
      assert.equal(study(f, rings, spec.bin), undefined)
    }
  }
  assert.equal(matches, 1)
  assert.ok(index.length / 3 <= 12000)
  for (let i = 0; i < index.length; i += 3) {
    const t = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(t.getArea() > 1e-8)
  }
})

test('Only the clipped copy in the eastern tile is silent in Illustrated', () => {
  const data = new URL('../public/harbor/14-4829-6151.gz', import.meta.url)
  const { building } = decode(gunzipSync(readFileSync(data)))
  const pick = studiesFor('4829,6151')
  let hits = 0
  for (let i = 0; i < building.length; i++) {
    const f = building.feature(i)
    if (f.id !== 2760554620) continue
    for (const rings of classifyRings(f.loadGeometry())) {
      const drawClip = pick(f, rings, undefined)
      if (!drawClip) continue
      hits++
      const m = new Batch()
      drawClip(m)
      assert.equal(m.pack().index.length, 0)
      assert.equal(pick(f, rings, spec.bin), undefined)
      rings[0][0].x++
      assert.equal(pick(f, rings, undefined), undefined)
    }
  }
  assert.equal(hits, 1)
})

test('Geometry restores the exact original indices in both Kingsbridge tiles', () => {
  const read = (path) => gunzipSync(readFileSync(new URL(`../public/${path}.gz`, import.meta.url)))
  const rows = ['nyc', 'districts'].flatMap((key) => JSON.parse(read(`records/${key}`)))
  const { cells } = footprintIndex(rows)
  for (const tx of [4828, 4829]) {
    const path = `records/bins/${tx}-6151`
    const extra = existsSync(new URL(`../public/${path}.gz`, import.meta.url))
      ? footprintIndex(JSON.parse(read(path))).cells : undefined
    const layers = decode(read(`harbor/14-${tx}-6151`))
    const pick = studiesFor(`${tx},6151`)
    const feature = tx === 4828 ? spec.feature : 2760554620
    const study = (f, rings, bin) => f.id === feature && bin === (tx === 4828 ? spec.bin : undefined)
      ? pick(f, rings, bin) : undefined
    const batches = buildLayers(layers, tx, 6151, tileMatcher(cells, tx, 6151, extra), null, null, { study })
    assert.equal(batches.flatMap((b) => b.studies ?? []).length, 1)
    const selected = batches.find((b) => b.studies)
    partition(selected, (tx - 4824) * TILE, -9 * TILE)
    const { buildings, studies, index } = selected
    const [{ slot, count }] = studies
    const [, , start, end, bin] = buildings.slice(slot, slot + 5)
    assert.ok(count > 0)
    assert.equal(bin, tx === 4828 ? spec.bin : 0)
    assert.equal(end - start - count, tx === 4828 ? batch.indices.length : 0)
    const geometry = new BufferGeometry()
    geometry.setIndex(new BufferAttribute(index, 1))
    geometry.userData = { buildings, studies }
    const original = index.slice()
    applySelection(geometry, null, null, true)
    assert.deepEqual(index, original.slice().fill(0, start, start + count))
    applySelection(geometry, null, null, false)
    assert.deepEqual(index.subarray(start, start + count), original.subarray(start, start + count))
    assert.ok(index.subarray(start + count, end).every((i) => i === 0))
  }
})

test('Rolled roof, screen and lower wing remain distinct from the suspended blue wall', () => {
  near(above(25, 3.6).y, 18.12)
  near(above(25, 17).y, 24.632)
  near(above(4, 7).y, 9.26)
  near(above(53, 8).y, 23.41)
  near(above(59, 8).y, 26.62)
  near(above(34, 18).y, 26.4)
  near(above(19, -2).y, 4.46)
  near(front(19, 1.95).z, -0.21)
  near(front(19, 8.5).z, 1)
  near(front(19, 8.08).z, 1.24)
  assert.ok(front(19, 8.5).kind > 9.125)
})

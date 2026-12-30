import test from 'node:test'
import assert from 'node:assert/strict'
import { inwardPoints, meshProbe } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1062235.json' with { type: 'json' }

const [tx, ty] = spec.tile
const file = new URL(`../public/harbor/14-${tx}-${ty}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
const match = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry().filter((ring) => match(feature, [ring], 1062235))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1062235)(m)
const { position, index, detail } = m.pack()
const points = inwardPoints(position, spec.ring)

const hit = meshProbe(points, index, detail, (p, kind) => ({ x: p.x, y: p.y, depth: p.z, kind }))
const front = (x, h) => hit([x, h, -4], [0, 0, 1])
const top = (x, z) => hit([x, 50, z], [0, -1, 0])
function near(actual, target, tolerance = 0.003) {
  assert.ok(Math.abs(actual - target) < tolerance, `${actual} vs ${target}`)
}

test('1062235: pitched nave and drifting ridge; only the clipped northern copy is suppressed', () => {
  assert.ok(index.length / 3 < 12000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  near(top(7.068, 20).y, 11.927)
  near(top(3, 20).y, 8.636, 0.01)
  near(top(12, 20).y, 7.967, 0.01)
  const { tile: [x, y], feature: id } = spec.bufferClip
  const path = new URL(`../public/harbor/14-${x}-${y}.gz`, import.meta.url)
  const layer = decode(gunzipSync(readFileSync(path))).building
  const adjacent = [...features(layer)].find((f) => f.id === id)
  const select = studiesFor(`${x},${y}`)
  const copies = adjacent.loadGeometry().filter((ring) => select(adjacent, [ring], spec.bin))
  assert.equal(copies.length, 1)
  assert.equal(select(adjacent, copies, 0), undefined)
  const empty = new Batch()
  select(adjacent, copies, spec.bin)(empty)
  assert.equal(empty.indices.length, 0)
})

test('1062235: bell screen, gallery, flanking tracery and projecting porch survive packing', () => {
  near(top(7.7, -0.06).y, 14.375)
  near(top(2.31, -0.06).y, 10.055)
  near(front(7.61, 10.51).depth, -0.08)
  for (let i = 0; i < 8; i++) {
    const x = 7.607 + (i - 3.5) * 0.895
    for (const dx of [-0.105, 0.105]) near(front(x + dx, 7.81).kind, 9.375)
    near(front(x, 7.81).depth, -0.12)
  }
  for (const x of [2.31, 13.124]) {
    for (let i = 0; i < 6; i++) near(front(x + (i - 2.5) * 0.39, 5.48).kind, 9.375)
    for (const dx of [-0.82, 0, 0.82]) near(front(x + dx, 2.12).depth, -0.064)
  }
  for (const x of [5.507, 7.607, 9.707]) {
    near(front(x + 0.22, 1.26).depth, -0.105)
    near(front(x, 2.84).kind, 9.25)
    near(top(x, -0.83).y, 4.25, 0.09)
  }
  for (const p of points) if (p.y < 2) assert.ok(p.z >= -1.002)
})

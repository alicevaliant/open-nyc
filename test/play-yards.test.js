import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { ORIGIN, TILE } from '../src/geo.js'
import { playYards } from '../src/play-yards.js'
import { indexSurface } from '../src/surfaces.js'
import { Batch, buildLayers, decode } from '../src/tiles.js'

const grade = -1.29
const flat = () => grade
const square = (x, y, r) => [
  { x: x - r, y: y - r },
  { x: x + r, y: y - r },
  { x: x + r, y: y + r },
  { x: x - r, y: y + r },
  { x: x - r, y: y - r },
]
function run(rings, skip, ground = flat, m = new Batch()) {
  const landuse = {
    length: rings.length,
    feature: (id) => ({
      id,
      type: 3,
      properties: { class: 'playground' },
      extent: TILE,
      loadGeometry: () => rings[id],
    }),
  }
  playYards(m, { landuse }, ...ORIGIN, skip, ground)
  return m
}

test('Green Central Knoll set stays on the rendered playground surface, with tower, swing beam and tunnel', () => {
  const layers = decode(
    gunzipSync(readFileSync(new URL('../public/harbor/14-4827-6160.gz', import.meta.url))),
  )
  const m = new Batch()
  const skip = (x, z) => Math.hypot(x - 5961, z - 1275) > 16
  function gardens(...batches) {
    const samples = batches.map((b) => indexSurface(b.pos, b.indices))
    const ground = (x, z) => samples.reduce((y, sample) => sample(x, z, y), -Infinity)
    playYards(m, layers, 4827, 6160, skip, ground)
    const heights = new Set()
    for (let i = 0; i < m.pos.length; i += 3) {
      const [x, y, z] = m.pos.slice(i, i + 3)
      assert.equal(skip(x, z), false)
      assert.equal(ground(x, z), grade)
      heights.add(Math.round((y - grade) * 100))
    }
    for (const cm of [372, 282, 138]) assert.ok(heights.has(cm))
  }
  buildLayers(layers, 4827, 6160, () => null, undefined, undefined, { gardens })
  assert.ok(m.indices.length > 0)
})

test('clipped, open, buffered, empty and hollow outlines do not leak into the batch', () => {
  const m = run([
    [square(5, 100, 14)],
    [square(TILE + 10, 130, 9)],
    [square(70, 100, 12).slice(1)],
    [],
    [square(150, 150, 20), square(150, 150, 19).reverse()],
  ])
  assert.equal(m.indices.length, 0)
  const courtyard = run([[square(100, 100, 40), square(100, 100, 15).reverse()]])
  assert.ok(courtyard.indices.length)
  for (let i = 0; i < courtyard.pos.length; i += 3) {
    const dist = Math.max(Math.abs(courtyard.pos[i] - 100), Math.abs(courtyard.pos[i + 2] - 100))
    assert.ok(dist > 15 && dist < 40)
  }
})

test('invalid ground and narrow exclusion strips between supports veto a placement', () => {
  const site = [[square(40, 50, 3.55)]]
  assert.ok(run(site).indices.length)
  for (const y of [null, NaN, -1.05, -1.2, 0, 16, -2])
    assert.equal(run(site, undefined, () => y).indices.length, 0)
  const strip = (x) => x > 40.4 && x < 41
  assert.equal(run(site, strip).indices.length, 0)
  assert.equal(run(site, undefined, (x) => (strip(x) ? -1.05 : grade)).indices.length, 0)
})

test('repeated dense builds preserve earlier geometry, vary color and disperse within 5000 triangles', () => {
  const rings = Array.from({ length: 120 }, (_, i) => [
    square(50 + (i % 12) * 100, 50 + Math.floor(i / 12) * 100, 24),
  ])
  const m = new Batch()
  m.flat(
    [
      [0, 0],
      [0, 1],
      [1, 1],
      [1, 0],
    ],
    0,
    0,
  )
  const initial = m.indices.slice()
  run(rings, undefined, flat, m)
  assert.deepEqual(m.indices.slice(0, 6), initial)
  const next = run(rings)
  assert.deepEqual(next.pack(), run(rings).pack())
  assert.deepEqual(next.pos, m.pos.slice(12))
  assert.ok(next.indices.length > 4500 * 3 && next.indices.length <= 5000 * 3)
  assert.ok(m.indices.slice(6).every((i) => i >= 4 && i < m.pos.length / 3))
  const quadrants = new Set(),
    colors = new Set()
  for (let i = 0; i < next.pos.length; i += 3) {
    quadrants.add(`${next.pos[i] > 600},${next.pos[i + 2] > 500}`)
    colors.add(next.colors.slice(i, i + 3).join(','))
  }
  assert.equal(quadrants.size, 4)
  assert.ok(colors.size > 8)
})

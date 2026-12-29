import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { BufferGeometry, BufferAttribute } from 'three'
import { Batch, buildLayers, decode, features } from '../src/tiles.js'
import { partition } from '../src/districts.js'
import { applySelection } from '../src/block.js'
import { studiesFor } from '../src/study.js'
import { tileMatcher, footprintIndex } from '../src/records.js'
import { places, TILE } from '../src/geo.js'
import { indexSurface } from '../src/surfaces.js'
import plaza from '../surveys/penn-plaza.json' with { type: 'json' }

const study = studiesFor('4824,6157')
const read = (path) => gunzipSync(readFileSync(new URL(`../public/${path}.gz`, import.meta.url)))

test('Penn Station: matching respects the full ring, the elevated base and absent BINs', () => {
  assert.equal(studiesFor('4824,6156').elevated, undefined)
  let triangles = 0
  for (const p of plaza.parts) {
    const f = { id: p.id, extent: 4096, properties: { render_height: p.height, render_min_height: p.base } }
    const ring = [...p.ring, p.ring[0]].map(([x, z]) => ({ x, y: z + 12288 }))
    const fit = p.base ? study.elevated : study
    const draw = fit(f, [ring], p.bin ?? undefined)
    assert.ok(draw, p.role)
    assert.equal(fit(f, [ring], 1082908), undefined)
    assert.equal(fit(f, [ring, ring], p.bin), undefined)
    f.properties.render_min_height++
    assert.equal(fit(f, [ring], p.bin), undefined)
    f.properties.render_min_height--
    ring[1].x++
    assert.equal(fit(f, [ring], p.bin), undefined)
    const batch = new Batch()
    draw(batch)
    const { position, index } = batch.pack()
    assert.ok(position.every(Number.isFinite) && index.every((i) => 3 * i < position.length))
    const heights = position.filter((_, i) => i % 3 === 1)
    if (p.role === 'vault') assert.equal(Math.max(...heights), Math.fround(25.05)) // 5 cm steel ribs
    if (p.role === 'gateway') assert.ok(Math.max(...heights) > 11 && Math.max(...heights) < 13)
    triangles += index.length / 3
  }
  assert.ok(triangles < 38000)
})

test('Penn Plaza: all fitted ranges switch together; both new landings stay clear', () => {
  const rows = ['nyc', 'districts'].flatMap((name) => JSON.parse(read('records/' + name)))
  const { cells } = footprintIndex(rows)
  const batches = buildLayers(
    decode(read('harbor/14-4824-6157')),
    4824,
    6157,
    tileMatcher(cells, 4824, 6157),
    null,
    null,
    { study },
  )
  const stops = ['moynihan', 'penn-station'].map((walk) => places.find((p) => p.walk === walk))
  const bins = []
  for (const batch of batches) {
    partition(batch, 0, -3 * TILE)
    const { buildings, studies = [], index, detail, position } = batch
    const original = index.slice()
    const g = new BufferGeometry()
    g.userData = { buildings, studies }
    g.setIndex(new BufferAttribute(index, 1))
    g.setAttribute('detail', new BufferAttribute(detail, 3))
    const ranges = studies.filter(({ slot }) => {
      const bin = buildings[slot + 4]
      return bin ? plaza.parts.some((p) => p.bin === bin) : buildings[slot] > 881.104
    })
    for (const { slot } of ranges) bins.push(buildings[slot + 4])
    for (const mode of [true, false, true]) {
      applySelection(g, null, null, mode)
      for (const { slot, count } of ranges) {
        const first = buildings[slot + 2],
          end = buildings[slot + 3]
        assert.ok(count > 0 && first + count < end)
        const expected = original.slice(first, end)
        if (mode) expected.fill(0, 0, count)
        else expected.fill(0, count)
        assert.deepEqual(index.slice(first, end), expected)
      }
    }
    const sample = indexSurface(position, original)
    for (const stop of stops) assert.ok(sample(stop.x, stop.z) <= stop.streetView.deck + 0.01)
  }
  assert.deepEqual(bins.sort(), plaza.parts.map((p) => p.bin ?? 0).sort())
})

test('only W 33rd gets a curb out of five service lines with the same ID', () => {
  const layers = decode(read('harbor/14-4824-6157'))
  const street = [...features(layers.transportation)].find((f) => f.id === 56714400)
  assert.equal(street.loadGeometry().length, 5)
  const transportation = { length: 1, feature: () => street }
  const [{ roads }] = buildLayers({ transportation }, 4824, 6157, () => null)
  assert.equal(roads.length, 6)
  const unit = TILE / 4096
  assert.ok(Math.hypot(roads[0] - 2162 * unit, roads[1] - (3216 - 12288) * unit) < 0.01)
  assert.ok(Math.hypot(roads[2] - 1857 * unit, roads[3] - (3044 - 12288) * unit) < 0.01)
  assert.equal(roads[4], 3.5)
})

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { BufferGeometry, BufferAttribute } from 'three'
import { Batch, features, decode, buildLayers } from '../src/tiles.js'
import { footprintIndex, tileMatcher } from '../src/records.js'
import { partition } from '../src/districts.js'
import { drawStudy, studiesFor } from '../src/study.js'
import { applySelection } from '../src/block.js'
import { TILE, places } from '../src/geo.js'
import { indexSurface } from '../src/surfaces.js'
import spec from '../src/studies/1061938.json' with { type: 'json' }
import source from '../surveys/1061938.json' with { type: 'json' }

// Never ask the assertion formatter for a whole tile diff on failure.
function sameBuffer(actual, expected) {
  assert.equal(actual.constructor, expected.constructor)
  assert.equal(actual.length, expected.length)
  const i = actual.findIndex((value, k) => !Object.is(value, expected[k]))
  if (i !== -1) assert.equal(actual[i], expected[i], `Mesh mismatch at offset ${i}`)
}

const read = (path) => gunzipSync(readFileSync(new URL(`../public/${path}.gz`, import.meta.url)))
const layers = decode(read('harbor/14-4826-6153'))
const fit = studiesFor('4826,6153')
const unit = TILE / 4096

test('a study needs the correct tile, BIN, complete part and revision of the footprint', () => {
  const feature = [...features(layers.building)].find((f) => f.id === spec.feature)
  const ring = feature.loadGeometry().find((r) => fit(feature, [r], spec.bin))
  assert.ok(ring)
  assert.equal(studiesFor('4826,6152')(feature, [ring], spec.bin), undefined)
  assert.equal(fit(feature, [ring], 1061937), undefined)
  assert.equal(fit(feature, [ring, ring], spec.bin), undefined)
  ring[2].x++
  assert.equal(fit(feature, [ring], spec.bin), undefined)
})

test('fifteen openings, a stepped roof and a finite, bounded batch facing the library stop', () => {
  for (const k of ['bin', 'feature', 'tile', 'ring', 'legend', 'palette', 'ornament'])
    assert.deepEqual(spec[k], source[k])
  assert.deepEqual(
    spec.openings.map((o) => o[0]),
    source.openings.map((o) => o[0]),
  )
  assert.equal(spec.openings.length, 15)
  assert.ok(spec.fit.heldOut >= 50 && spec.fit.medianError <= 0.25 && spec.fit.withinHalfMetre >= 0.75)
  assert.ok(spec.fit.bandErrorPx.every((n) => n <= 6))
  const m = new Batch()
  drawStudy(m, spec)
  const { position, index, detail } = m.pack()
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.every((i) => i * 3 < position.length) && index.length <= 6000 * 3)
  const roof = indexSurface(position, index)
  const [a, b, c, d] = spec.ring
  const center = (t) => [0, 1].map((i) => (((a[i] + b[i]) * (1 - t) + (c[i] + d[i]) * t) * unit) / 2)
  for (const [t, height] of [
    [0.03, 21.75],
    [0.25, 23.36],
    [0.58, 19.5],
    [0.92, 5.7],
  ])
    assert.ok(Math.abs(roof(...center(t), -2) + 0.68 - height) < 0.25)
  const {
    x,
    z,
    streetView: { yaw },
  } = places.find((p) => p.walk === 'grange-library')
  const [X, Z] = center(0)
  assert.ok(Math.abs(yaw - Math.atan2(X - x, z - Z)) < 0.008)
  assert.equal(roof(x, z, -2), -2)
})

test('Illustrated and Geometry share one selectable BIN; a city survey takes precedence over both', () => {
  const rows = JSON.parse(read('records/nyc')).filter((r) => r[0] === spec.bin)
  assert.equal(rows[0][5], source.address)
  const match = tileMatcher(footprintIndex(rows).cells, ...spec.tile)
  const batch = buildLayers(layers, ...spec.tile, match, null, null, { study: fit }).find(
    (b) => b.studies,
  )
  assert.equal(batch.studies.length, 1)
  partition(batch, 2 * TILE, -7 * TILE)
  const { buildings, studies, index, detail } = batch
  const [{ slot, count }] = studies
  const [x, z, first, end, bin] = buildings.slice(slot, slot + 5),
    split = first + count
  assert.equal(bin, spec.bin)
  assert.equal(count, 30)
  const base = index.slice(),
    colors = detail.slice()
  const g = new BufferGeometry()
  g.userData = { buildings, studies }
  g.setAttribute('detail', new BufferAttribute(detail, 3))
  g.setIndex(new BufferAttribute(index, 1))
  const target = { x, z, bin, polys: [] }
  const check = (from, to) => sameBuffer(index, base.slice().fill(0, from, to))
  applySelection(g, null, null, true)
  check(first, split)
  applySelection(g, target, null, false)
  check(split, end)
  assert.ok(detail[base[first] * 3 + 2] >= 9.5)
  assert.equal(detail[2], colors[2])
  for (const mode of [true, false]) {
    applySelection(g, target, new Map([[bin, { polys: [] }]]), mode)
    check(first, end)
    sameBuffer(detail, colors)
  }
  applySelection(g, null, null, true)
  check(first, split)
  sameBuffer(g.userData.original, base)
})

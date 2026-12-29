import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { BufferGeometry, BufferAttribute } from 'three'
import { Batch, decode, buildLayers, features } from '../src/tiles.js'
import { footprintIndex, tileMatcher } from '../src/records.js'
import { studiesFor, drawStudy } from '../src/study.js'
import { partition } from '../src/districts.js'
import { applySelection } from '../src/block.js'
import { sylvan } from '../src/sylvan.js'
import { walkSurface } from '../src/blocks.js'
import { TILE, places } from '../src/geo.js'
import { landing, sightline } from '../src/walk.js'
import { indexSurface } from '../src/surfaces.js'
import lots from '../surveys/sylvan-lots.json' with { type: 'json' }
import houses from '../src/studies/sylvan-roofs.json' with { type: 'json' }

const read = (path) => gunzipSync(readFileSync(new URL(`../public/${path}.gz`, import.meta.url)))
const unit = TILE / 4096

test('Twenty lots share just two map features, but each still toggles and selects separately', () => {
  const rows = JSON.parse(read('records/nyc'))
  const match = tileMatcher(footprintIndex(rows).cells, 4826, 6152)
  const layers = decode(read('harbor/14-4826-6152'))
  const [main, near] = buildLayers(layers, 4826, 6152, match, null, null, {
    study: studiesFor('4826,6152'),
  })
  partition(near, 2 * TILE, -8 * TILE)
  const { studies, buildings, index, detail } = near
  // Morris–Jumel shares the tile. Check exactly the terrace lots here,
  // then toggle every study, including its neighbor, below.
  const terraceBins = new Set(lots.map((lot) => lot.bin))
  assert.equal(new Set(lots.map((l) => l.feature)).size, 2)
  const bins = studies.map(({ slot }) => buildings[slot + 4]).filter((bin) => terraceBins.has(bin))
  assert.equal(bins.length, 20)
  assert.equal(new Set(bins).size, 20)
  for (const lot of lots) assert.ok(bins.includes(lot.bin))
  const g = new BufferGeometry()
  g.userData = { buildings, studies }
  g.setIndex(new BufferAttribute(index, 1))
  g.setAttribute('detail', new BufferAttribute(detail, 3))
  const original = index.slice()
  for (const mode of [true, false, true]) {
    applySelection(g, null, null, mode)
    for (const { slot, count } of studies) {
      const first = buildings[slot + 2],
        split = first + count,
        end = buildings[slot + 3]
      assert.ok(index.subarray(mode ? first : split, mode ? split : end).every((i) => i === 0))
      const [a, b] = mode ? [split, end] : [first, split]
      assert.deepEqual(index.subarray(a, b), original.subarray(a, b))
    }
  }
  // The mapped minor road ID also covers unrelated segments: only the lane should disappear.
  const road = [...features(layers.transportation)].find((f) => f.id === 4004564940)
  const segments = new Set()
  for (let i = 0; i < main.roads.length; i += 6)
    segments.add(
      Array.from(
        main.roads.subarray(i, i + 4),
        (x, j) => Math.round(x / unit) - (j % 2 ? -32768 : 8192),
      ).join(','),
    )
  for (const line of road.loadGeometry())
    for (let i = 1; i < line.length; i++) {
      const a = line[i - 1],
        b = line[i]
      if ([a.x, b.x, a.y, b.y].some((v) => v < 0 || v > 4096)) continue
      const key = [a.x, a.y, b.x, b.y].join(',')
      assert.equal(segments.has(key), key !== '3914,3086,3782,3013', key)
    }
})

test('A full lane remains clear between measured roofs and the stoops face inward', () => {
  const m = new Batch()
  for (const spec of houses) {
    const lot = lots.find((l) => l.bin === spec.bin)
    for (const key in lot) assert.deepEqual(spec[key], lot[key])
    drawStudy(m, spec)
  }
  const { position, index, detail } = m.pack()
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.every((i) => i * 3 < position.length) && index.length / 3 < 54000)
  const buildings = indexSurface(position, index)
  for (const {
    ring: [a, b],
    height,
  } of houses) {
    const x = ((a[0] + b[0]) * unit) / 2,
      z = ((a[1] + b[1]) * unit) / 2
    const angle = Math.atan2(b[1] - a[1], b[0] - a[0])
    const at = (u, v) =>
      buildings(
        x + u * Math.cos(angle) - v * Math.sin(angle),
        z + u * Math.sin(angle) + v * Math.cos(angle),
        -2,
      )
    assert.ok(Math.abs(at(0, -1) + 0.68 - height) < 0.25)
    assert.ok([-2, -1, 0, 1, 2].some((u) => at(u, 0.9) > 0))
  }
  const annex = buildings(12051 * unit, -29748 * unit)
  assert.ok(annex > 1 && annex < 4)
  const pavement = walkSurface('sylvan', sylvan())
  const floor = (x, z) => pavement(x, z, buildings(x, z, -2))
  const p = landing(
    [],
    places.find((p) => p.walk === 'sylvan'),
    floor,
  )
  assert.ok(p && Math.abs(p.y - 0.85) < 0.05)
  const forward = { x: Math.sin(p.yaw), z: -Math.cos(p.yaw) }
  assert.ok(sightline(p, { ...forward, y: -0.1 }, floor))
  for (let d = -4.5; d <= 58; d += 0.5)
    for (const side of [-1, 0, 1]) {
      const h = floor(p.x + d * forward.x - side * forward.z, p.z + d * forward.z + side * forward.x)
      assert.ok(Math.abs(h + 0.83) < 0.04)
    }
})

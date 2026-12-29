import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Group, Mesh, BufferGeometry, BufferAttribute } from 'three'
import { streets } from '../src/streets.js'
import { pedestrian } from '../src/pedestrian.js'
import { Batch, buildTile, buildLayers, decode } from '../src/tiles.js'
import { footprintIndex, tileMatcher } from '../src/records.js'
import { partition } from '../src/districts.js'
import { drawStudy, studiesFor } from '../src/study.js'
import { applySelection } from '../src/block.js'
import { TILE, ORIGIN, unlisted } from '../src/geo.js'
import { indexSurface } from '../src/surfaces.js'
import house from '../surveys/3002219.json' with { type: 'json' }
import carriage from '../surveys/3002222.json' with { type: 'json' }
import hall from '../surveys/1011370.json' with { type: 'json' }
import house3002221 from '../surveys/3002221.json' with { type: 'json' }
import house3002327 from '../surveys/3002327.json' with { type: 'json' }
import house1009860 from '../surveys/1009860.json' with { type: 'json' }
import house4043494 from '../surveys/4043494.json' with { type: 'json' }
import house5042188 from '../surveys/5042188.json' with { type: 'json' }
import house1009847 from '../surveys/1009847.json' with { type: 'json' }
import house1009848 from '../surveys/1009848.json' with { type: 'json' }
import house1009830 from '../surveys/1009830.json' with { type: 'json' }
import house3001785 from '../surveys/3001785.json' with { type: 'json' }
import house1009862 from '../surveys/1009862.json' with { type: 'json' }
import house3001784 from '../surveys/3001784.json' with { type: 'json' }
import house3001782 from '../surveys/3001782.json' with { type: 'json' }
import house3001980 from '../surveys/3001980.json' with { type: 'json' }
import house3001783 from '../surveys/3001783.json' with { type: 'json' }
import house2000228 from '../surveys/2000228.json' with { type: 'json' }
import house5000820 from '../surveys/5000820.json' with { type: 'json' }
import house2000229 from '../surveys/2000229.json' with { type: 'json' }
import house5000494 from '../surveys/5000494.json' with { type: 'json' }
import latimer from '../surveys/4538072.json' with { type: 'json' }
import edenwald from '../surveys/2066596.json' with { type: 'json' }
import lighthouse from '../surveys/5157462.json' with { type: 'json' }
import licLibrary from '../surveys/4463561.json' with { type: 'json' }
import conference from '../surveys/5087656.json' with { type: 'json' }
import lefferts from '../surveys/3347228.json' with { type: 'json' }
import tredwell from '../surveys/1008785.json' with { type: 'json' }
import keeper from '../surveys/2018218.json' with { type: 'json' }
import woodrow from '../surveys/5079725.json' with { type: 'json' }

const read = (path) => gunzipSync(readFileSync(new URL(`../public/${path}.gz`, import.meta.url)))
const sites = new Map([
  [house3002221, 'chauncey'],
  [house3002327, 'joralemon-58'],
  [house1009860, 'grove-16'],
  [house4043494, 'armstrong-house'],
  [house5042188, 'austen-house'],
  [house1009847, 'commerce-39'],
  [house1009848, 'commerce-41'],
  [house1009830, 'bedford-half'],
  [house3001785, 'willow-151'],
  [house1009862, 'bedford-95'],
  [house3001784, 'willow-155'],
  [house3001782, 'willow-159'],
  [house3001980, 'pierrepont-76'],
  [house3001783, 'willow-157'],
  [house2000228, 'bertine-419'],
  [house5000820, 'westervelt-344'],
  [house2000229, 'bertine-417'],
  [house5000494, 'westervelt-327'],
  [latimer, 'latimer'],
  [edenwald, 'edenwald'],
  [lighthouse, 'lighthouse-museum'],
  [licLibrary, 'lic-library'],
  [conference, 'conference-house'],
  [lefferts, 'lefferts'],
  [tredwell, 'tredwell'],
  [keeper, 'keeper-house'],
  [woodrow, 'woodrow'],
  [house, 'joralemon'],
  [carriage, 'carriage-house'],
  [hall, 'abingdon'],
])

test('each new street study replaces exactly one matched map part, including on a shared tile', () => {
  const rows = ['nyc', 'districts'].flatMap((k) => JSON.parse(read(`records/${k}`)))
  const { cells } = footprintIndex(rows)
  const seen = []
  for (const key of new Set([...sites.keys()].map((s) => s.tile.join(',')))) {
    const [x, y] = key.split(',').map(Number)
    const extra =
      existsSync(new URL(`../public/records/bins/${x}-${y}.gz`, import.meta.url)) ? footprintIndex(JSON.parse(read(`records/bins/${x}-${y}`))).cells : undefined
    const layers = decode(read(`harbor/14-${x}-${y}`))
    const batches = buildLayers(layers, x, y, tileMatcher(cells, x, y, extra), null, null, {
      study: studiesFor(key),
    })
    for (const batch of batches.filter((b) => b.studies)) {
      partition(batch, (x - ORIGIN[0]) * TILE, (y - ORIGIN[1]) * TILE)
      const { position, index, detail, buildings, studies } = batch
      const g = new BufferGeometry()
      g.userData = { buildings, studies }
      g.setIndex(new BufferAttribute(index, 1))
      g.setAttribute('detail', new BufferAttribute(detail, 3))
      const original = index.slice()
      for (const { slot, count } of studies) {
        const [, , first, end, bin] = buildings.slice(slot, slot + 5)
        if (!bin) continue // The merged shop shell is checked separately.
        const entry = [...sites].find(([s]) => s.bin === bin)
        assert.ok(entry)
        seen.push(bin)
        const split = first + count
        const stop = unlisted.find((p) => p.walk === entry[1])
        const sample = indexSurface(position, original.subarray(split, end))
        assert.equal(sample(stop.x, stop.z, -2), -2)
        // Extra relief for the Austen dormers and the pierced Westervelt veranda.
        const budget = bin === 5042188 || bin === 5000820 ? 14500 : 12000
        assert.ok(count > 0 && end - split > 0 && end - split <= 3 * budget)
        for (const illustrated of [true, false, true]) {
          applySelection(g, null, null, illustrated)
          const expected = original.slice(first, end)
          if (illustrated) expected.fill(0, 0, count)
          else expected.fill(0, count)
          assert.deepEqual(index.slice(first, end), expected)
        }
      }
    }
  }
  assert.deepEqual(seen.sort(), [...sites.keys()].map((s) => s.bin).sort())
})

test('135 Joralemon: two dormers above the pitched roof, not a third floor; porch and stair stand clear', () => {
  const mesh = new Batch()
  drawStudy(mesh, house)
  const { position, index, detail } = mesh.pack()
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  const local = position.slice(),
    span = Math.hypot(16, 3)
  for (let i = 0; i < local.length; i += 3) {
    const dx = position[i] - (1812 * TILE) / 4096,
      dz = position[i + 2] - (5120 * TILE) / 4096
    const x = (16 * dx + 3 * dz) / span,
      out = (16 * dz - 3 * dx) / span,
      h = position[i + 1] + 0.68
    local.set([x, h, out], i)
    assert.ok(h < 12.88 && out < 5.35)
    if (detail[i + 2] > 9.125) assert.ok(h < 10.24 && (h < 7.46 || h > 8.77))
  }
  const at = indexSurface(local, index)
  const close = (actual, expected) =>
    assert.ok(Math.abs(actual - expected) < 0.06, `${actual} vs ${expected}`)
  close(at(3.5, -5.24), 12.12)
  close(at(3.5, -0.44), 9.13)
  for (const x of [1.91, 4.88]) close(at(x, -0.44), 10.67)
  close(at(3.5, 1.98), 5.02)
  for (let i = 1; i < 8; i++) close(at(6, 2.17 + i * 0.27), 1.405 * (1 - i / 8))
  assert.equal(at(3.5, 5.7, -2), -2)
})

test('individual walks land at the surveyed camera, not the nearest fallback corner', () => {
  // Use the same street refresh as pedestrian.drop, including cars and
  // furniture. The bare tile and the detailed sidewalk can differ in height.
  const tiles = new Map()
  function mesh({ position, index, roads }) {
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new BufferAttribute(position, 3))
    geometry.setIndex(new BufferAttribute(index, 1))
    const obj = new Mesh(geometry)
    obj.userData.roads = roads
    return obj
  }
  function tileAt(x, z) {
    const tx = ORIGIN[0] + Math.floor(x / TILE), ty = ORIGIN[1] + Math.floor(z / TILE)
    const key = `${tx}-${ty}`
    if (!tiles.has(key)) {
      tiles.set(key, buildTile(read(`harbor/14-${key}`), tx, ty).map(mesh))
    }
    return tiles.get(key)
  }
  const view = {
    tileAt, ground: () => -2, street: streets(new Group(), undefined, mesh),
    landmarks: mesh({ position: new Float32Array(), index: new Uint16Array() }),
    setWalking() {},
  }
  const missed = []
  for (const walk of sites.values()) {
    const stop = unlisted.find((p) => p.walk === walk)
    const pose = {}
    const ok = pedestrian(view, pose).drop({ ...stop, y: 1 })
    if (!ok || pose.x !== stop.x || pose.z !== stop.z) missed.push(walk)
  }
  assert.deepEqual(missed, [])
})

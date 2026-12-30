import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Group, Mesh, BufferGeometry, BufferAttribute } from 'three'
import { streets } from '../src/streets.js'
import { pedestrian } from '../src/pedestrian.js'
import { Batch, buildTile, buildLayers, decode } from '../src/tiles.js'
import { footprintIndex, tileMatcher } from '../src/records.js'
import { partition } from '../src/districts.js'
import { drawStudy, studiesFor } from '../src/study.js'
import garden from '../surveys/garden-parts.json' with { type: 'json' }
import penn from '../surveys/penn-plaza.json' with { type: 'json' }
import circle from '../surveys/circle-parts.json' with { type: 'json' }
import grange from '../src/studies/1061938.json' with { type: 'json' }
import terrace from '../src/studies/sylvan-roofs.json' with { type: 'json' }
import { fifth } from '../src/shop-openings.js'
import { applySelection } from '../src/block.js'
import { TILE, ORIGIN, unlisted } from '../src/geo.js'
import { indexSurface } from '../src/surfaces.js'
import house from '../surveys/3002219.json' with { type: 'json' }

const read = (path) => gunzipSync(readFileSync(new URL(`../public/${path}.gz`, import.meta.url)))
// Keys identify the neighboring tile and the repeated BIN, not the owner tile.
const bufferCounts = new Map([
  ['4825,6156/1046764', 1],
  ['4823,6160/1079153', 1],
  ['4833,6152/2082433', 1],
  ['4823,6165/3396582', 2],
  ['4827,6157/4005016', 1],
  ['4824,6159/1001674', 1],
  ['4824,6159/1001905', 1],
  ['4825,6156/1036082', 1],
  ['4824,6157/1034221', 1],
  ['4824,6160/1001143', 1],
  ['4823,6160/1001320', 1],
  ['4823,6159/1002288', 1],
  ['4824,6158/1006818', 1],
  ['4824,6159/1006836', 1],
  ['4823,6158/1011170', 1],
  ['4824,6158/1011698', 1],
  ['4825,6158/1017019', 1],
  ['4824,6157/1017084', 1],
  ['4825,6157/1017084', 1],
  ['4825,6158/1017084', 1],
  ['4825,6157/1017124', 1],
  ['4824,6157/1017602', 1],
  ['4825,6158/1018279', 1],
  ['4825,6158/1018895', 1],
  ['4824,6155/1030880', 1],
  ['4824,6155/1033718', 1],
  ['4825,6157/1034203', 1],
  ['4824,6157/1034215', 1],
  ['4825,6156/1046670', 1],
  ['4825,6156/1046765', 1],
  ['4826,6155/1046842', 1],
  ['4826,6156/1047971', 1],
  ['4826,6156/1048902', 1],
  ['4826,6154/1056039', 1],
  ['4826,6154/1058803', 1],
  ['4826,6154/1059496', 1],
  ['4826,6152/1062235', 1],
  ['4826,6153/1062244', 1],
  ['4826,6152/1063531', 1],
  ['4826,6151/1064361', 1],
  ['4827,6154/1074330', 1],
  ['4826,6154/1076680', 1],
  ['4823,6159/1077426', 1],
  ['4823,6159/1079146', 1],
  ['4823,6160/1079215', 1],
  ['4823,6160/1079216', 1],
  ['4825,6157/1081059', 1],
  ['4824,6159/1081966', 1],
  ['4827,6152/2002870', 1],
  ['4829,6153/2005755', 1],
  ['4828,6151/2014129', 1],
  ['4825,6163/3026500', 1],
  ['4825,6163/3026581', 1],
  ['4826,6160/3071480', 1],
  ['4824,6160/3250346', 1],
  ['4824,6167/3385667', 1],
  ['4831,6159/4079979', 3],
  ['4831,6157/4112147', 1],
  ['4832,6156/4430341', 1],
])

function studyTile(key, cells) {
  const [x, y] = key.split(',').map(Number)
  const bins = `records/bins/${x}-${y}`
  const extra = existsSync(new URL(`../public/${bins}.gz`, import.meta.url))
    ? footprintIndex(JSON.parse(read(bins))).cells : undefined
  const layers = decode(read(`harbor/14-${x}-${y}`))
  const batches = buildLayers(layers, x, y, tileMatcher(cells, x, y, extra), null, null, {
    study: studiesFor(key),
  })
  return { x, y, batches: batches.filter(b => b.studies) }
}

function selectionGeometry({ index, detail, buildings, studies }) {
  const g = new BufferGeometry()
  g.userData = { buildings, studies }
  g.setIndex(new BufferAttribute(index, 1))
  g.setAttribute('detail', new BufferAttribute(detail, 3))
  return g
}

function checkBuffer(g, original, first, end, count) {
  assert.ok(count > 0)
  assert.equal(first + count, end)
  for (const illustrated of [true, false, true]) {
    applySelection(g, null, null, illustrated)
    const expected = original.slice(first, end)
    if (illustrated) expected.fill(0)
    assert.deepEqual(g.index.array.slice(first, end), expected)
  }
}

// Derive expected studies from the surveys, not from the registry under test.
// Earlier camera links have names instead of the bin-<number> convention.
const aliases = new Map([
  [3002221, 'chauncey'],
  [3002327, 'joralemon-58'],
  [1009860, 'grove-16'],
  [4043494, 'armstrong-house'],
  [5042188, 'austen-house'],
  [1009847, 'commerce-39'],
  [1009848, 'commerce-41'],
  [1009830, 'bedford-half'],
  [3001785, 'willow-151'],
  [1009862, 'bedford-95'],
  [3001784, 'willow-155'],
  [3001782, 'willow-159'],
  [3001980, 'pierrepont-76'],
  [3001783, 'willow-157'],
  [2000228, 'bertine-419'],
  [5000820, 'westervelt-344'],
  [2000229, 'bertine-417'],
  [5000494, 'westervelt-327'],
  [4538072, 'latimer'],
  [2066596, 'edenwald'],
  [5157462, 'lighthouse-museum'],
  [4463561, 'lic-library'],
  [5087656, 'conference-house'],
  [3347228, 'lefferts'],
  [1008785, 'tredwell'],
  [2018218, 'keeper-house'],
  [5079725, 'woodrow'],
  [3002219, 'joralemon'],
  [3002222, 'carriage-house'],
  [1011370, 'abingdon'],
])
const sites = new Map()
const surveyTiles = new Set()
const surveyDir = new URL('../surveys/', import.meta.url)
for (const file of readdirSync(surveyDir)) {
  if (!/^\d{7}\.json$/.test(file) || file === '1061938.json') continue // separate library pilot
  const { bin, tile } = JSON.parse(readFileSync(new URL(file, surveyDir)))
  assert.equal(file, `${bin}.json`)
  sites.set(bin, aliases.get(bin) ?? `bin-${bin}`)
  surveyTiles.add(tile.join(','))
}

test('each individual study has one survey and one unlisted camera', () => {
  const named = new Set(aliases.values())
  const walks = unlisted.map(p => p.walk).filter(w => w?.startsWith('bin-') || named.has(w))
  assert.deepEqual([...sites.values()].sort(), walks.sort())
})

test('each new street study replaces exactly one matched map part, including on a shared tile', () => {
  const rows = ['nyc', 'districts'].flatMap((k) => JSON.parse(read(`records/${k}`)))
  const { cells } = footprintIndex(rows)
  const seen = []
  for (const key of surveyTiles) {
    const { x, y, batches } = studyTile(key, cells)
    // The library and row houses have dedicated mesh tests but share these tiles.
    const neighbors = new Set([grange, ...terrace].filter((s) => s.tile.join(',') === key).map((s) => s.bin))
    // Multi-part sites contribute several matched parts per BIN.
    const parts = circle.filter((p) => p.tx === x && y === 6156).map((p) => p.bin)
    if (key === garden.tile.join(',')) {
      for (const p of garden.parts) if (!p.unassigned) parts.push(garden.bin)
      for (const p of penn.parts) if (p.bin) parts.push(p.bin)
    }
    let shopCount = 0
    for (const batch of batches) {
      partition(batch, (x - ORIGIN[0]) * TILE, (y - ORIGIN[1]) * TILE)
      const { position, index, buildings, studies } = batch
      const g = selectionGeometry(batch)
      const original = index.slice()
      for (const { slot, count } of studies) {
        const [, , first, end, bin] = buildings.slice(slot, slot + 5)
        if (!bin) continue // The merged shop shell is checked separately.
        // The Fifth Avenue storefront shares Cronyn House's tile, not its BIN.
        if (key === fifth.tile && bin === fifth.bin) {
          shopCount++
          continue
        }
        if (bufferCounts.has(`${key}/${bin}`)) continue // Checked below on every buffer tile.
        const part = parts.indexOf(bin)
        if (part !== -1) {
          parts.splice(part, 1)
          continue
        }
        if (neighbors.delete(bin)) continue
        const walk = sites.get(bin)
        assert.ok(walk, `unexpected study ${bin} on ${key}`)
        seen.push(bin)
        const split = first + count
        const stop = unlisted.find((p) => p.walk === walk)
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
    assert.deepEqual(parts, [])
    assert.equal(neighbors.size, 0)
    assert.equal(shopCount, key === fifth.tile ? 1 : 0)
  }
  assert.deepEqual(seen.sort(), [...sites.keys()].sort())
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

test('neighboring tiles keep every recorded buffer copy in Geometry only', () => {
  const rows = ['nyc', 'districts'].flatMap((k) => JSON.parse(read(`records/${k}`)))
  const { cells } = footprintIndex(rows)
  const bufferSeen = new Map()
  for (const key of new Set([...bufferCounts.keys()].map((k) => k.split('/')[0]))) {
    const { batches } = studyTile(key, cells)
    for (const batch of batches) {
      const { buildings, studies } = batch
      const g = selectionGeometry(batch)
      const original = batch.index.slice()
      for (const { slot, count } of studies) {
        const [, , first, end, bin] = buildings.slice(slot, slot + 5)
        const buffer = `${key}/${bin}`
        if (bufferCounts.has(buffer)) {
          checkBuffer(g, original, first, end, count)
          bufferSeen.set(buffer, (bufferSeen.get(buffer) ?? 0) + 1)
          continue
        }
      }
    }
  }
  assert.deepEqual(bufferSeen, bufferCounts)
})

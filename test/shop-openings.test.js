import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { BufferGeometry, BufferAttribute } from 'three'
import { buildLayers, decode } from '../src/tiles.js'
import { tileMatcher, footprintIndex } from '../src/records.js'
import { partition } from '../src/districts.js'
import { applySelection } from '../src/block.js'
import { shellFor } from '../src/inventory.js'
import { studiesFor } from '../src/study.js'
import { TILE } from '../src/geo.js'
import { fifth, hudson } from '../src/shop-openings.js'
import { gingers } from '../src/gingers.js'
import { henrietta } from '../src/henrietta.js'
import { wallStyle } from '../src/facades.js'

const read = (path) =>
  JSON.parse(gunzipSync(readFileSync(new URL(`../public/records/${path}.gz`, import.meta.url))))

test('Both shops replace one street quad, keep the roof and restore the original shell', () => {
  const { cells } = footprintIndex(read('nyc').concat(read('districts')))
  const uses = new Map(read('uses'))
  const walls = new Map(read('exteriors').map((r) => [r[0], r]))
  for (const site of [fifth, hudson]) {
    const [x, y] = site.tile.split(',').map(Number)
    const extra = site === fifth ? footprintIndex(read(`bins/${x}-${y}`)).cells : undefined
    const layers = decode(
      gunzipSync(readFileSync(new URL(`../public/harbor/14-${x}-${y}.gz`, import.meta.url))),
    )
    const batches = buildLayers(layers, x, y, tileMatcher(cells, x, y, extra), walls, uses, {
      study: studiesFor(site.tile),
      replacement: shellFor(site.tile),
    })
    // A tile can also contain individually surveyed buildings on other blocks.
    const isShop = (b, { slot }) => b.buildings[slot + 4] === (site.bin || 0)
    const changed = batches.filter((b) => b.studies?.some((s) => isShop(b, s)))
    assert.equal(changed.length, 1)
    const batch = changed[0]
    partition(batch, (x - 4824) * TILE, (y - 6160) * TILE)
    const { buildings, studies, index, position, detail } = batch
    const shop = studies.filter((s) => isShop(batch, s))
    assert.equal(shop.length, 1)
    const [{ slot, count }] = shop
    const first = buildings[slot + 2],
      split = first + count,
      end = buildings[slot + 3]
    assert.equal(buildings[slot + 4], site.bin || 0)
    const original = index.slice()
    const cut = index[split + count - 6] * 3
    assert.ok(Math.abs(position[cut + 1] + 0.68 - site.height) < 0.001)
    assert.ok(wallStyle(detail[cut + 2]).pitch > 3)
    assert.ok(end - split > count + 42 && end - split < count + 15000)
    assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
    assert.deepEqual(index.slice(first, first + 3), index.slice(split, split + 3))
    const g = new BufferGeometry()
    g.userData = { buildings, studies }
    g.setIndex(new BufferAttribute(index, 1))
    g.setAttribute('detail', new BufferAttribute(detail, 3))
    for (const mode of [true, false, true]) {
      applySelection(g, null, null, mode)
      assert.ok(index.subarray(mode ? first : split, mode ? split : end).every((i) => i === 0))
      const [a, b] = mode ? [split, end] : [first, split]
      assert.deepEqual(index.slice(a, b), original.slice(a, b))
    }
  }
})

test('Each bar has a room behind its glass, but no walkable counters', () => {
  for (const [site, model] of [
    [fifth, gingers],
    [hudson, henrietta],
  ]) {
    const { position, glass, walkIndex } = model()
    assert.equal(walkIndex.length, 0)
    const [x, z] = site.left.map((v) => (v * TILE) / 4096)
    const a = Math.atan2(site.right[1] - site.left[1], site.right[0] - site.left[0])
    const depths = (p) =>
      Array.from(
        { length: p.length / 3 },
        (_, i) => -(p[i * 3] - x) * Math.sin(a) + (p[i * 3 + 2] - z) * Math.cos(a),
      )
    const body = depths(position),
      panes = depths(glass.position)
    assert.ok(Math.min(...body) < -2.5 && Math.min(...body) > -2.851)
    assert.ok(Math.min(...panes) > -1 && Math.max(...panes) > 0)
    assert.ok(Math.max(...body) > 1.4 && Math.max(...body) < 1.8)
  }
})

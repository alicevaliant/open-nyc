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
import parts from '../surveys/circle-parts.json' with { type: 'json' }

const read = (path) => gunzipSync(readFileSync(new URL(`../public/${path}.gz`, import.meta.url)))

test('A buffered copy, moved corner, changed roof or another BIN cannot inherit a tower', () => {
  const p = parts.find((p) => p.part === 83),
    study = studiesFor('4824,6156')
  const ring = p.r.map(([x, z]) => ({ x, y: z + 16384 }))
  const feature = {
    id: p.id,
    extent: 4096,
    properties: { render_height: p.h, render_min_height: p.base },
  }
  assert.ok(study(feature, [ring], p.bin))
  assert.equal(studiesFor('4825,6156')(feature, [ring], p.bin), undefined)
  assert.equal(study(feature, [ring], p.bin + 1), undefined)
  feature.properties.render_height--
  assert.equal(study(feature, [ring], p.bin), undefined)
  feature.properties.render_height++
  ring[1].x++
  assert.equal(study(feature, [ring], p.bin), undefined)
})

test('Circle parts and individual studies share a tile through partitioning and mode switches', () => {
  const rows = ['nyc', 'districts'].flatMap((name) => JSON.parse(read('records/' + name)))
  const { cells } = footprintIndex(rows)
  // The Fifth Avenue tower draws on 4825,6157 and the two East Side
  // studies on 4826,6156. Only their Geometry copies belong here.
  const neighbors = [1036082, 1046670, 1046764, 1046765]
  const bins = [],
    empty = []
  let triangles = 0
  for (const x of [4824, 4825]) {
    const key = x + ',6156'
    const layers = decode(read('harbor/14-' + x + '-6156'))
    const batches = buildLayers(layers, x, 6156, tileMatcher(cells, x, 6156), null, null, {
      study: studiesFor(key),
      replacement: shellFor(key),
    })
    for (const batch of batches) {
      const { studies, buildings, index, detail, position } = batch
      if (!studies) continue
      partition(batch, (x - 4824) * TILE, -4 * TILE)
      assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
      assert.ok(index.every((i) => i * 3 < position.length))
      for (const { slot, count } of studies) {
        const n = buildings[slot + 3] - buildings[slot + 2] - count
        const bin = buildings[slot + 4]
        if (bin === 1041224 || bin === 1086876) {
          assert.equal(x, 4825)
          assert.ok(count > 0 && n > 0)
        }
        if (neighbors.includes(bin)) {
          assert.equal(x, 4825)
          assert.ok(count > 0)
          assert.equal(n, 0)
        }
        bins.push(bin)
        triangles += n / 3
        if (!n) empty.push(buildings[slot + 4])
      }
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
    }
  }
  assert.deepEqual(bins.sort(), parts.map((p) => p.bin).concat(neighbors, 1041224, 1086876).sort())
  assert.deepEqual(empty.sort(), [1024910, 1026318, 1027191, ...neighbors])
  assert.ok(triangles > 0 && triangles < 52000)
})

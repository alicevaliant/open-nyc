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
import { places, TILE } from '../src/geo.js'
import garden from '../surveys/garden-parts.json' with { type: 'json' }

const read = (path) => gunzipSync(readFileSync(new URL(`../public/${path}.gz`, import.meta.url)))

const study = studiesFor('4824,6157')

test('Madison Square Garden: match complete parts, not a shared map ID or another BIN', () => {
  for (const part of garden.parts) {
    const bin = part.unassigned ? undefined : garden.bin
    const feature = {
      id: part.id, extent: 4096,
      properties: { render_height: part.height, render_min_height: 0 },
    }
    const ring = [...part.ring, part.ring[0]].map(([x, z]) => ({ x, y: z + 12288 }))
    assert.ok(study(feature, [ring], bin))
    assert.equal(study(feature, [ring], part.unassigned ? garden.bin : 1083026), undefined)
    assert.equal(studiesFor('4824,6156')(feature, [ring], bin), undefined)
    feature.properties.render_height++
    assert.equal(study(feature, [ring], bin), undefined)
    feature.properties.render_height--
    ring[1].x++
    assert.equal(study(feature, [ring], bin), undefined)
  }
})

test('the Penn Plaza tile retains the office tower and both arena interpretations', () => {
  const rows = ['nyc', 'districts'].flatMap((name) => JSON.parse(read('records/' + name)))
  const { cells } = footprintIndex(rows)
  const layers = decode(read('harbor/14-4824-6157'))
  const batches = buildLayers(layers, 4824, 6157, tileMatcher(cells, 4824, 6157), null, null, {
    study, replacement: shellFor('4824,6157'),
  })
  let parts = 0, anonymous = 0, triangles = 0, office = 0
  const channels = new Set()
  for (const batch of batches) {
    partition(batch, 0, -3 * TILE)
    const { buildings, studies = [], index, detail, position } = batch
    const g = new BufferGeometry()
    g.userData = { buildings, studies }
    g.setIndex(new BufferAttribute(index, 1))
    g.setAttribute('detail', new BufferAttribute(detail, 3))
    const original = index.slice()
    for (let slot = 0; slot < buildings.length; slot += 5) {
      if (buildings[slot + 4] === 1083026) {
        office++
        assert.ok(studies.some((s) => s.slot === slot))
      }
    }
    // The gateway and elevated wings are also unassigned, but east of
    // the Garden. Use the original registry point, not a new mesh vertex.
    const arena = studies.filter(({ slot }) => {
      const bin = buildings[slot + 4]
      return bin === garden.bin || (!bin && buildings[slot] < 881.104)
    })
    for (const { slot, count } of arena) {
      if (buildings[slot + 4] === garden.bin) parts++
      else anonymous++
      const split = buildings[slot + 2] + count, end = buildings[slot + 3]
      assert.ok(count > 0 && split < end)
      triangles += (end - split) / 3
      for (const i of index.subarray(split, end)) {
        const x = position[i * 3], y = position[i * 3 + 1], z = position[i * 3 + 2]
        assert.ok(Math.hypot(x - 881.104, z + 4070.524) < 105 && y > -3 && y < 46)
        if (detail[i * 3 + 2] === 8.75 && Math.abs(y - 0.32) < 0.01) {
          channels.add(Math.round(Math.atan2(z + 4070.524, x - 881.104) * 24 / Math.PI))
        }
      }
    }
    for (const mode of [true, false, true]) {
      applySelection(g, null, null, mode)
      for (const { slot, count } of arena) {
        const first = buildings[slot + 2], end = buildings[slot + 3]
        const expected = original.slice(first, end)
        if (mode) expected.fill(0, 0, count)
        else expected.fill(0, count)
        assert.deepEqual(index.slice(first, end), expected)
      }
    }
  }
  assert.equal(office, 1)
  assert.equal(parts, 12)
  assert.equal(anonymous, 3)
  assert.equal(channels.size, 48)
  assert.ok(triangles < 28000)
})

test('the roof and Eighth Avenue views are paired for Walk and Fly up', () => {
  const street = places.find((p) => p.walk === 'msg')
  const roof = places.find((p) => p.slug === 'msg-roof')
  assert.equal(roof.landing, street)
  assert.equal(street.returnView, roof.view)
  const { yaw, pitch } = street.streetView
  const dx = roof.x - street.x, dz = roof.z - street.z
  assert.ok(Math.abs(dx * Math.cos(yaw) + dz * Math.sin(yaw)) < 6)
  // The tower screen is about 72 m out from the drum center.
  const d = dx * Math.sin(yaw) - dz * Math.cos(yaw) - 72
  assert.ok(d > 0)
  assert.ok(1 - Math.tan(pitch) * d > 12 && 1 - Math.tan(pitch) * d < 30)
})

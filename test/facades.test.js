import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { frontage, wallPlan, wallStyle } from '../src/facades.js'
import { nearbyTrim } from '../src/fronts.js'
import { buildLayers, buildTile } from '../src/tiles.js'
import { partition } from '../src/districts.js'
import { TILE } from '../src/geo.js'

// A road following the x axis at z=0, with facades on the south side.
test('frontage requires a nearby outward street, independent of traffic direction', () => {
  for (const ends of [
    [0, 60],
    [60, 0],
  ]) {
    const width = frontage([ends[0], 0, ends[1], 0, 5, 1])
    assert.equal(width(30, 10, 1, 0), 10)
    for (const args of [
      [30, 10, -1, 0],
      [30, 10, 0, 1],
      [30, 5, 1, 0],
      [30, 30, 1, 0],
      [85, 10, 1, 0],
    ])
      assert.equal(width(...args), 0)
  }
})
test('fitted bays survive selection and honor only plausible city floor counts', () => {
  for (const [kind, width, length, expected] of [
    [1, 0, 1, 'blank'],
    [1, 0, 10, 'side'],
    [2, 15, 17, 'glass'],
    [1, 9, 9, 'row'],
    [1, 16, 8, 'shop'],
    [1, 16, 19, 'loft'],
  ]) {
    const { code, bays, left } = wallPlan(length, 14.32, kind, width, 4, 1980)
    const selected = Math.fround(code + 10)
    assert.equal(selected - 10, code)
    assert.deepEqual(wallStyle(selected), { style: expected, pitch: 3.75 })
    const phase = (Math.floor(code * 32) % 2) * 0.5
    assert.ok(Number.isInteger(left + phase) && Number.isInteger(left + bays + phase))
  }
  assert.equal(wallStyle(wallPlan(16, 14.32, 1, 12, 80, 1910).code).pitch, 3)
})
test('shared edges have blank masonry on both sides; perpendicular street corners remain separate', () => {
  const layer = (...features) => ({ length: features.length, feature: (i) => features[i] })
  function house(x, height) {
    return {
      type: 3,
      properties: { render_height: height },
      extent: TILE,
      loadGeometry: () => [
        [
          [x, 10],
          [x + 10, 10],
          [x + 10, 20],
          [x, 20],
          [x, 10],
        ].map(([x, y]) => ({ x, y })),
      ],
    }
  }
  const street = {
    type: 2,
    properties: { class: 'minor' },
    extent: TILE,
    loadGeometry: () => [
      [
        { x: 0, y: 0 },
        { x: 60, y: 0 },
      ],
    ],
  }
  const batches = buildLayers(
    { building: layer(house(10, 12), house(20, 18)), transportation: layer(street) },
    4824,
    6160,
    () => null,
  )
  const styles = []
  for (const { detail, position } of batches)
    for (let i = 0; i < detail.length; i += 3) {
      if (position[i + 1] !== -2 || detail[i + 2] < 1 || detail[i + 2] >= 2.5) continue
      styles.push(wallStyle(detail[i + 2]).style)
      i += 9
    }
  assert.deepEqual(styles, ['row', 'blank', 'side', 'side', 'loft', 'side', 'side', 'blank'])
})
test('Fifth Avenue trim uses only unmasked fronts and stays within one local mesh budget', () => {
  const batches = buildTile(gunzipSync(readFileSync('public/harbor/14-4824-6157.gz')), 4824, 6157)
  const parts = batches.map((batch) => {
    partition(batch, 0, -3 * TILE)
    const attributes = Object.fromEntries(
      ['position', 'detail', 'tint'].map((k) => [k, { array: batch[k] }]),
    )
    return { attributes, index: { array: batch.index, version: 0 } }
  })
  const p = { x: 1633, z: -3840 }
  const m = nearbyTrim(parts, p)
  assert.ok(m.index.length > 3000 && m.index.length <= 6500 * 3)
  assert.ok(m.position.every(Number.isFinite))
  assert.equal(nearbyTrim(parts, { x: 5000, z: 4000 }).index.length, 0)
  for (const { index } of parts) {
    index.array.fill(0)
    index.version++
  }
  assert.equal(nearbyTrim(parts, p).index.length, 0)
})

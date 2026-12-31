import { classifyRings } from '@mapbox/vector-tile'
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Batch, decode, features } from '../../../src/tiles.js'
import { studiesFor } from '../../../src/study.js'
import { draw } from '../../../src/houses/manhattan/1080959.js'
import spec from '../../../surveys/1080959.json' with { type: 'json' }

test('West 41st: replace only the west octagon, above the square tower', () => {
  const bytes = readFileSync(new URL('../../../public/harbor/14-4824-6157.gz', import.meta.url))
  const { building } = decode(gunzipSync(bytes))
  const study = studiesFor('4824,6157')
  const select = id => {
    const f = [...features(building)].find(row => row.id === id)
    return classifyRings(f.loadGeometry()).map(rings => study(f, rings, spec.bin)).filter(Boolean)
  }
  assert.equal(select(2878210762).length, 0) // square support
  assert.equal(select(2878210782).length, 0) // east tower
  const batch = new Batch()
  const matches = select(2878210790)
  assert.equal(matches.length, 1)
  matches[0](batch)
  const { position, index } = batch.pack()
  assert.ok(index.length / 3 < 12000)
  const radii = h => {
    const values = []
    for (let i = 0; i < position.length; i += 3) {
      const [x, y, z] = position.subarray(i, i + 3)
      assert.ok(y >= 29.92 && y <= 45.78)
      const r = Math.hypot(x - 602.0642, z + 5034.1553)
      assert.ok(r < 3.5)
      if (Math.abs(y + .68 - h) < .01) values.push(r)
    }
    return Math.max(...values)
  }
  assert.ok(radii(33.1) > 2.8 && radii(33.1) < 3.1)
  assert.ok(radii(42.4) > .55 && radii(42.4) < .7)
  assert.ok(radii(46.45) > .06 && radii(46.45) < .09)
})

test('West 41st: each front lancet has a returned, bowed head above its blind panel', () => {
  const batch = new Batch()
  draw(batch, spec)
  // The first drum facet runs 1.88 m along (-2, 5) from its north corner.
  const head = []
  for (let i = 0; i < batch.pos.length; i += 3) {
    const dx = batch.pos[i] - 600.2346, dz = batch.pos[i + 2] + 5036.2898
    const x = (-2 * dx + 5 * dz) / Math.sqrt(29), depth = (-5 * dx - 2 * dz) / Math.sqrt(29)
    const h = batch.pos[i + 1] + .68
    if (h > 32.24 && h < 32.86 && depth >= 0) head.push({ x, depth, h })
  }
  for (const center of [.47, 1.41]) {
    const cusp = head.filter(p => Math.abs(p.x - center) < .01)
    assert.ok(cusp.some(p => p.depth < .03 && p.h > 32.6 && p.h < 32.7))
    assert.ok(cusp.some(p => p.depth > .12 && p.h > 32.74))
    for (const side of [-1, 1]) {
      assert.ok(head.some(p => Math.abs(p.x - center - side * .19) < .02 && p.h > 32.6 && p.depth > .12))
    }
  }
})

import { classifyRings } from '@mapbox/vector-tile'
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Batch, decode, features } from '../../../src/tiles.js'
import { studiesFor } from '../../../src/study.js'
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

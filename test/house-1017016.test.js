import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { classifyRings } from '@mapbox/vector-tile'
import { TILE } from '../src/geo.js'
import { Batch, decode } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import { indexSurface } from '../src/surfaces.js'
import spec from '../surveys/1017016.json' with { type: 'json' }

test('29 East 32nd: stacked lights, high grille and four sashes below the sloping roof', () => {
  const tile = new URL('../public/harbor/14-4824-6158.gz', import.meta.url)
  const { building } = decode(gunzipSync(readFileSync(tile)))
  const match = studiesFor('4824,6158'), batch = new Batch()
  let drawn = 0
  for (let i = 0; i < building.length; i++) {
    const part = building.feature(i)
    if (part.id !== spec.feature) continue
    for (const rings of classifyRings(part.loadGeometry())) {
      const draw = match(part, rings, spec.bin)
      if (!draw) continue
      drawn++
      assert.equal(part.properties.render_height, 16)
      assert.equal(match(part, rings, 1018279), undefined)
      draw(batch)
    }
  }
  assert.equal(drawn, 1)
  const { position, detail, index } = batch.pack()
  assert.ok(index.length / 3 <= 12000)
  assert.ok(detail.every(Number.isFinite) && position.every(Number.isFinite))
  const local = position.slice()
  for (let i = 0; i < local.length; i += 3) {
    const x = position[i] - 3822 * TILE/4096, z = position[i+2] + 7974 * TILE/4096
    local.set([(15*x+8*z)/17, position[i+1]+0.68, (15*z-8*x)/17], i)
  }
  const sample = indexSurface(local, index)
  for (const [d,h] of [[1,15.1725],[13,14.4825],[17,10.43],[27,10.43]]) {
    assert.ok(Math.abs(sample(4,-d)-h) < 0.002)
  }
  function glazed(x,y,z) {
    for (let i = 0; i < local.length; i += 3) {
      if (detail[i+2] > 9.125 && Math.hypot(local[i]-x,local[i+1]-y,local[i+2]-z) < 0.002) return
    }
    assert.fail(`Missing glass at ${x}, ${y}, ${z}`)
  }
  for (const x of [1.6,6.14]) {
    glazed(x-0.39,7.24,0.04)
    glazed(x-0.39,8.79,0.04)
  }
  for (let i = 0; i < local.length; i += 3) {
    if (local[i+1] < 7) assert.ok(local[i+2] < 0.001, 'retain shop frontage')
  }
  glazed(3.85,9.67,0.033)
  for (const x of [1.79,3.15,4.54,5.92]) glazed(x-0.52,13.1,0.04)
})

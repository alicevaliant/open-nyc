import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { walkSurface } from '../src/blocks.js'
import { modeledFront } from '../src/front-masks.js'
import { TILE } from '../src/geo.js'
import { layout } from '../src/road-layout.js'
import { stonewall } from '../src/stonewall.js'
import { genericSign } from '../src/storefronts.js'
import { indexSurface } from '../src/surfaces.js'
import { Batch, buildLayers, decode, features } from '../src/tiles.js'

const layers = decode(
  gunzipSync(readFileSync(new URL('../public/harbor/14-4824-6158.gz', import.meta.url))),
)
const s = TILE / 4096,
  x = 337 * s,
  z = (3314 - 8192) * s
const batch = new Batch()
stonewall(batch)
const model = batch.pack()

test('only the two Christopher faces trade generic trim for the built fronts', () => {
  for (const [id, left, right] of [
    [2478580190, [319, 3317], [337, 3314]],
    [2478580320, [337, 3314], [352, 3311]],
  ]) {
    const feature = [...features(layers.building)].find((f) => f.id === id)
    const ring = feature.loadGeometry().find((r) => r.some((p) => p.x === left[0] && p.y === left[1]))
    let matched = 0
    for (let i = 1; i < ring.length; i++) {
      const a = ring[i - 1],
        b = ring[i]
      if (modeledFront(((a.x + b.x) * s) / 2, ((a.y + b.y) / 2 - 8192) * s)) {
        assert.deepEqual([a.x, a.y], right)
        assert.deepEqual([b.x, b.y], left)
        matched++
      }
    }
    assert.equal(matched, 1)
  }
  assert.equal(genericSign([147.75, -2206.96]), false)
  assert.equal(genericSign([147.76, -2206.96]), true)
})

test('the front skins follow separate city roofs; the flag racks and lit windows face the park', () => {
  const { position, index, detail, tint, buildings } = model
  assert.equal(buildings.length, 0, 'selection stays with the original buildings')
  assert.ok(index.length / 3 < 8500)
  assert.ok(index.every((v) => v * 3 < position.length))
  const lights = new Set(),
    flags = new Set()
  for (let i = 0; i < position.length; i += 3) {
    const dx = position[i] - x,
      dz = position[i + 2] - z,
      h = position[i + 1] + 0.68,
      inn = dx < 0.182 * dz - 0.0004,
      slope = inn ? 6 : 5,
      len = Math.hypot(slope, 1),
      along = (dx * slope - dz) / len,
      out = (dx + dz * slope) / len
    assert.ok(Math.abs(along) <= 3 * len * s + 0.001 && out >= -0.009 && out < 0.77)
    assert.ok(h >= -0.041 && h <= (inn ? 6.681 : 8.081))
    if (out > 0.33) assert.ok(h > 2.8)
    if (out > 0.58) {
      assert.ok(inn)
      flags.add(along < -5.35 ? 'left' : along < -2.85 ? 'middle' : 'right')
    }
    if (detail[i + 2] !== 9) continue
    if (tint[i] === 255 && tint[i + 1] === 41) {
      assert.ok(along > -5.4 && along < -3.7)
      lights.add(h < 1.58 ? 'Inn' : h < 1.876 ? 'Stonewall' : 'The')
    }
    if (along > 0.6 && along < 3 && h < 2.05) lights.add('pledge')
  }
  assert.equal(flags.size, 3)
  assert.deepEqual(lights, new Set(['The', 'Stonewall', 'Inn', 'pledge']))
})

test('both entrance walks and the camera side of Christopher Street have uninterrupted paving', () => {
  const [{ roads }, near] = buildLayers(layers, 4824, 6158, () => null)
  const { paving } = layout([roads], { x, z })
  const samples = [near, paving].map((m) => indexSurface(m.position, m.index))
  samples.push(walkSurface('stonewall', model))
  const height = (X, Z) => Math.max(...samples.map((sample) => sample(X, Z)))
  for (let a = -8; a < 6.9; a += 0.2) {
    const slope = a < 0 ? 6 : 5,
      len = Math.hypot(slope, 1)
    for (const d of [0.48, 1, 1.6]) {
      const y = height(x + (slope * a + d) / len, z + (-a + slope * d) / len)
      assert.ok(Math.abs(y + 0.68) < 0.01, `height ${y} at ${a},${d}`)
    }
  }
  assert.ok(Math.abs(height(152.9, -2195.5) + 0.68) < 0.01)
})

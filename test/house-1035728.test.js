import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1035728.json' with { type: 'json' }

test('515 Madison: only the 150 m shaft, with recessed triplet, divided bay and aerial', () => {
  const tile = decode(gunzipSync(readFileSync(new URL('../public/harbor/14-4825-6157.gz', import.meta.url))))
  const select = studiesFor('4825,6157'), batch = new Batch()
  const seen = []
  for (const f of features(tile.building)) {
    if (![2617317922, 2917371862, 2917371802, 2917371822].includes(f.id)) continue
    const rings = f.loadGeometry()
    assert.equal(select(f, rings, 0), undefined)
    const draw = select(f, rings, spec.bin)
    if (f.id !== spec.feature) assert.equal(draw, undefined)
    else {
      assert.equal(f.properties.render_height, 150)
      draw(batch)
    }
    seen.push(f.id)
  }
  assert.equal(seen.length, 4)
  const { position, index, detail } = batch.pack()
  assert.ok(index.length <= 36000 && position.every(Number.isFinite) && detail.every(Number.isFinite))
  const slots = [[], []], levels = new Set()
  let peak = 0
  for (let i = 0; i < position.length; i += 3) {
    const h = position[i + 1]
    peak = Math.max(peak, h)
    if (detail[i + 2] !== 9.375) continue
    assert.ok(h > 98 && h < 147)
    levels.add(h)
    for (const [j, k] of [0, 3].entries()) {
      const [x, z] = spec.ring[k], [X, Z] = spec.ring[(k + 1) % 4]
      const dx = position[i] - x * TILE / 4096, dz = position[i + 2] - z * TILE / 4096
      const span = Math.hypot(X - x, Z - z)
      const depth = ((X - x) * dz - (Z - z) * dx) / span
      if (Math.abs(depth + 0.23) < 0.001) slots[j].push(((X - x) * dx + (Z - z) * dz) / span)
    }
  }
  assert.equal(levels.size, 28)
  assert.ok(Math.abs(peak - 188.55) < 0.001)
  assert.deepEqual(slots.map(a => a.length), [224, 336])
  const top = slots[0].filter((_, i) => i % 56 < 4)
  for (const [i, target] of [2.07, 4.72, 7.21, 11.37].entries()) {
    assert.ok(Math.abs((top[4 * i] + top[4 * i + 1]) / 2 - target) < 0.001)
  }
})

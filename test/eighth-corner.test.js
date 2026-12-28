import assert from 'node:assert/strict'
import test from 'node:test'
import { eighthCorner } from '../src/eighth-corner.js'
import { Batch } from '../src/tiles.js'
import { TILE } from '../src/geo.js'

const batch = new Batch()
eighthCorner(batch)
const { position, detail, index } = batch.pack()

test('76 Eighth fits the 80 × 46 ft site, leaving the subway stair outside the steelwork', () => {
  assert.ok(index.length / 3 < 2700 && index.every((i) => i < position.length / 3))
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  let clearance = Infinity
  for (let i = 0; i < position.length; i += 3) {
    const x = position[i] - 128.854,
      z = position[i + 2] + 2849.954,
      u = 0.8774 * x + 0.4797 * z,
      v = 0.8774 * z - 0.4797 * x
    assert.ok(u > -6.5 && u < 18.23 && v < 15.92)
    if (position[i + 1] < 2.5) clearance = Math.min(clearance, v - 1.26)
  }
  assert.ok(clearance > 0.24 && clearance < 0.32)
})

test('dark glazed bays retreat one module above the sixth-floor terrace on both streets', () => {
  const counts = [0, 0, 0, 0]
  for (let i = 0; i < position.length; i += 3) {
    if (detail[i + 2] !== 9.375) continue
    const y = position[i + 1] + 0.68,
      upper = y > 20,
      inset = upper ? 3.6576 : 0
    if (!(upper ? y > 26 && y < 29 : y > 8 && y < 11)) continue
    const x = position[i] - (318 * TILE) / 4096,
      z = position[i + 2] + (6274 * TILE) / 4096,
      width = (-27 * x - 15 * z) / Math.hypot(27, 15),
      depth = (27 * z - 15 * x) / Math.hypot(27, 15)
    const row = upper ? 2 : 0
    if (Math.abs(depth - inset + 0.025) < 0.001) counts[row]++
    if (Math.abs(width - 24.384 + inset - 0.025) < 0.001) counts[row + 1]++
  }
  // Two upper vertices per pane across floors 3 and 8.
  assert.deepEqual(counts, [14, 8, 12, 6])
})

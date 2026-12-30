import test from 'node:test'
import assert from 'node:assert/strict'
import { Batch } from '../../../src/tiles.js'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/manhattan/1034346.js'
import { indexSurface } from '../../../src/surfaces.js'
import spec from '../../../surveys/1034346.json' with { type: 'json' }

const m = new Batch()
draw(m, spec)
const { position, detail, index } = m.pack()
const local = position.slice()
const span = Math.hypot(77, 43), step = span * TILE / 4096 / 12.68
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - 4238 * TILE / 4096
  const z = position[i + 2] + 10617 * TILE / 4096
  local.set([(77 * x + 43 * z) / span, position[i + 1] + 0.68, (77 * z - 43 * x) / span], i)
}

test('55 West 46th: six silver folds alternate with seven above the separate low wing', () => {
  assert.ok(local.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 36000)
  const courses = new Map()
  for (let i = 0; i < local.length; i += 3) {
    const out = local[i + 2]
    assert.ok(out <= 0.371 && out > -46.6)
    if (out < 0.36) continue
    const h = local[i + 1]
    assert.ok(h > 24 && h < 149)
    const row = Math.floor((148.52 - h) / 4.45)
    if (!courses.has(row)) courses.set(row, new Set())
    const lane = local[i] / step - 0.35
    assert.ok(Math.abs(lane - Math.round(lane)) < 0.001)
    courses.get(row).add(Math.round(lane))
  }
  assert.equal(courses.size, 28)
  for (const [row, lanes] of courses) {
    assert.deepEqual([...lanes], row % 2 ? [0, 2, 4, 6, 8, 10, 12] : [1, 3, 5, 7, 9, 11])
  }
})

test('55 West 46th: open screen, low deck and stepped inner plant, not a solid 150 m cap', () => {
  const at = indexSurface(local, index)
  for (const [x, z, h] of [[12, -0.2, 150.3], [32, -5, 140.6], [8, -15, 145.55],
    [21, -21, 149.15], [23, -12, 152.35], [16, -37, 145.4]]) {
    assert.ok(Math.abs(at(x, z) - h) < 0.002)
  }
  assert.equal(at(20, 3, -2), -2)
  assert.equal(at(20, -49, -2), -2)
})

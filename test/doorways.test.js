import assert from 'node:assert/strict'
import test from 'node:test'
import { Batch } from '../src/tiles.js'
import { trim } from '../src/trim.js'

// Along the x axis, the street is towards -z.
const wall = { x: 0, z: 0, dx: 1, dz: 0, length: 12, bays: 4, floors: 3 }
const bay = wall.length / wall.bays
function mesh(style, story, distance, budget = 480) {
  const m = new Batch()
  const height = story * wall.floors - 0.68
  const used = trim(m, { ...wall, style, height, distance }, budget)
  assert.equal(m.indices.length, 3 * used)
  assert.ok(used <= budget)
  return m
}

function corner(m, u, y, d) {
  const near = (a, b) => Math.abs(a - b) < 0.001
  return m.pos.some(
    (x, i) => i % 3 === 0 && near(x, u) && near(m.pos[i + 1], y) && near(m.pos[i + 2], -d),
  )
}

for (const style of ['row', 'lobby']) {
  const row = style === 'row'
  const entry = row ? bay / 2 : wall.length / 2
  const jamb = (row ? 0.24 : 0.33) * bay
  const rise = row ? 0.56 : 0
  const sill = -0.68 + rise
  test(`${style} hardware follows the fitted door and transom, without replacing distant trim`, () => {
    for (const story of [2.7, 4.5]) {
      const m = mesh(style, story, 6)
      const far = mesh(style, story, 65)
      const rail = sill + Math.min(2.21, (story * 0.88 - rise) * 0.79)
      for (const side of [-1, 1]) {
        assert.ok(corner(m, entry + side * jamb, rail + 0.033, 0.09))
        const pull = entry + side * bay * 0.065
        assert.ok(corner(m, pull + bay * 0.012, sill + 1.35, 0.115))
        assert.ok(!corner(far, pull + bay * 0.012, sill + 1.35, 0.115))
        assert.ok(corner(far, entry + side * jamb + 0.055, row ? sill : -2.05, 0.147))
      }
      if (row) {
        assert.ok(corner(m, entry - bay * 0.108 - 0.13, sill + 0.56, 0.072), 'letter slot')
      } else {
        assert.ok(corner(m, entry - jamb - 0.1, sill + 1.02, 0.21), 'buzzer panel')
      }
    }
  })
  test(`${style} detail respects partial frontage budgets`, () => {
    for (let budget = 0; budget <= 200; budget++) mesh(style, 3.2, 6, budget)
  })
}

import assert from 'node:assert/strict'
import test from 'node:test'
import { Batch } from '../src/tiles.js'
import { trim } from '../src/trim.js'

const row = {
  style: 'row',
  x: 0,
  z: 0,
  dx: 1,
  dz: 0,
  length: 6,
  bays: 2,
  height: 13,
  floors: 4,
  finish: 2,
}
const lobby = { ...row, style: 'lobby' }
const walkup = { ...lobby, length: 9.32, bays: 3, height: 18, floors: 5, finish: 1 }
const near = (x, v) => Math.abs(x - v) < 0.001

function render(wall, cap = 480) {
  const m = new Batch()
  const used = trim(m, wall, cap)
  assert.ok(used <= cap)
  assert.equal(m.indices.length, 3 * used)
  return m
}

function points(wall, cap) {
  const { pos } = render(wall, cap)
  return Array.from({ length: pos.length / 3 }, (_, i) => [pos[i * 3], pos[i * 3 + 1], -pos[i * 3 + 2]])
}

test('raised and grade entrances leave a clear approach between fitted cellar railings', () => {
  for (const wall of [row, lobby]) {
    const p = points(wall)
    const entry = wall === row ? 1.5 : 3
    const rail = p.filter(([, y, d]) => near(d, 0.933) && near(y, -0.55))
    assert.ok(rail.length >= 20)
    assert.ok(rail.every(([x]) => (wall === row ? x > 3 : Math.abs(x - entry) > 1.25)))
    if (wall === lobby) assert.equal(rail.filter(([x]) => x < entry).length, rail.length / 2)
    assert.ok(
      p.some(([x, y, d]) => near(d, 0.32) && Math.abs(x - entry) < 0.15 && y > 2.4),
      'arched transom keystone',
    )
    assert.ok(
      p.some(([, y, d]) => near(d, 0.215) && near(y, wall.height - 0.43)),
      'cornice modillions',
    )
    assert.ok(
      p.some(([, y, d]) => near(d, 0.223) && near(y, -0.68 + 0.79 * 3.42 + 0.196)),
      'parlor hood',
    )
    assert.ok(!points({ ...wall, distance: 60 }).some(([, , d]) => near(d, 0.933)))
    assert.equal(render({ ...wall, signs: [[entry, 0, 0, 2]] }).indices.length, 0)
    assert.deepEqual(render({ ...wall, signs: [[9, 0, 0, 2]] }).pack(), render(wall).pack())
  }
})

test('walk-up fire escapes are complete or omitted even with the last wall’s residual budget', () => {
  for (const floors of [4, 5, 6]) {
    const wall = { ...walkup, floors, height: 3.4 * floors - 0.68 }
    for (let cap = 0; cap <= 480; cap++) {
      const p = points(wall, cap)
      const steps = p.filter(([, , d]) => near(d, 1.08))
      if (!steps.length && cap < 480) continue
      for (let f = 1; f < floors; f++)
        assert.ok(steps.some(([, y]) => near(y, -0.68 + (f + 0.18) * 3.4)))
      assert.equal(p.filter(([, , d]) => near(d, 1.13)).length, 6 * 4, 'drop ladder rungs')
      assert.ok(
        p.every(
          ([x, y, d]) =>
            x > 0 &&
            x < wall.length &&
            (y === -2.05 || y >= -0.68) &&
            y <= wall.height &&
            d > 0.015 &&
            d <= 1.25,
        ),
      )
    }
  }
  for (const patch of [
    { style: 'row' },
    { finish: 9 },
    { finish: 2 },
    { floors: 7, height: 24 },
    { bays: 2, length: 6 },
  ]) {
    assert.ok(!points({ ...walkup, ...patch }).some(([, , d]) => near(d, 1.08)))
  }
})

// Fitted street edge of the 1896 flats at 165 W 80 St (14/4825/6155).
// The footprint and masonry are inputs, not a claim about the real fire escape.
test('an oblique walk-up replays in wall coordinates regardless of prior frontages', () => {
  const w = {
    ...walkup,
    x: 2266.14208984375,
    z: -7755.66455078125,
    dx: -0.8741609831902568,
    dz: -0.4856362583949468,
    length: 9.319483106982716,
  }
  const first = render(w)
  render(row)
  assert.deepEqual(render(w).pack(), first.pack())
  let platform = false
  for (let i = 0; i < first.pos.length; i += 3) {
    const x = first.pos[i] - w.x,
      z = first.pos[i + 2] - w.z
    const u = x * w.dx + z * w.dz,
      d = x * w.dz - z * w.dx
    assert.ok(u > 0 && u < w.length && d > 0.015 && d <= 1.25)
    if (near(d, 1.08) && near(u, 0.34)) platform = true
  }
  assert.ok(platform)
  const sign = [w.x + w.dx * 3, w.z + w.dz * 3, Math.atan2(w.dz, w.dx), 2]
  assert.equal(render({ ...w, signs: [sign] }).indices.length, 0)
})

test('a tall lobby gets lanterns or the Deco marquee instead of a cellar fence', () => {
  const wall = { ...lobby, bays: 7, length: 21, height: 48, floors: 12, finish: 1 }
  const plain = points(wall),
    deco = points({ ...wall, finish: 9 })
  assert.ok(plain.some(([, , d]) => near(d, 0.368)))
  assert.ok(plain.every(([, , d]) => d < 0.4))
  assert.ok(deco.some(([, y, d]) => near(d, 1.202) && y > 2.45))
  assert.ok(deco.every(([, y, d]) => y > 2.45 || d < 0.4))
})

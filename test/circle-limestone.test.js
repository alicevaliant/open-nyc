import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Batch } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { limestone, shells } from '../src/circle-limestone.js'
import parts from '../surveys/circle-parts.json' with { type: 'json' }

const house = parts.find((p) => p.part === 113)

test('the CPW House stops at its first terrace, leaving the upper tile steps in place', () => {
  assert.equal(house.bin, 1087839)
  assert.deepEqual(Object.keys(shells), ['113'])
  assert.equal(shells[113].kind, 0)
  const m = new Batch()
  limestone(m, house)
  assert.ok(m.indices.length / 3 <= 9000)
  const { position, index } = m.pack()
  assert.ok(position.every(Number.isFinite))
  assert.ok(index.every((i) => i < position.length / 3))
  for (let i = 1; i < position.length; i += 3) {
    assert.ok(position[i] >= -0.681 && position[i] <= shells[113].top)
  }
})

test('the four central lights, flanking triplets and canopy project east toward the park', () => {
  const m = new Batch()
  limestone(m, house)
  const a = house.r[12],
    b = house.r[11],
    dx = b[0] - a[0],
    dz = b[1] - a[1],
    span = Math.hypot(dx, dz),
    mid = (span * TILE) / 8192
  const rows = new Map()
  let canopy = 0
  for (let i = 0; i < m.pos.length; i += 3) {
    const X = m.pos[i] - (a[0] * TILE) / 4096,
      Z = m.pos[i + 2] - (a[1] * TILE) / 4096,
      x = (X * dx + Z * dz) / span - mid,
      z = (Z * dx - X * dz) / span,
      y = m.pos[i + 1]
    if (z > 2) {
      assert.ok(Math.abs(x) < 1.7 && y >= 2.55 && y < 3.9)
      canopy++
    }
    if (z > 0.05 && m.detail[i + 2] > 9.125 && Math.abs(x) < 10.1) {
      if (!rows.has(y)) rows.set(y, [])
      rows.get(y).push(x)
    }
  }
  assert.ok(canopy > 0)
  // Lower corners of the apertures on the 2nd and 3rd rows.
  const corners = (lo, hi) => [...rows].filter(([y]) => y > lo && y < hi).flatMap(([, xs]) => xs)
  assert.equal(corners(3, 4).length, 12)
  const third = corners(6.2, 7)
  assert.equal(third.length, 20)
  assert.equal(third.filter((x) => Math.abs(x) < 4).length, 8)
})

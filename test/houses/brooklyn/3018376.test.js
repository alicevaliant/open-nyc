import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Batch } from '../../../src/tiles.js'
import { TILE } from '../../../src/geo.js'
import { indexSurface } from '../../../src/surfaces.js'
import { draw } from '../../../src/houses/brooklyn/3018376.js'
import spec from '../../../surveys/3018376.json' with { type: 'json' }

test('Pacific Library: front hip, transverse high point and falling cap over the reading room', () => {
  const m = new Batch()
  draw(m, spec)
  const { position, index, detail } = m.pack()
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  const [[x, z], [X, Z]] = spec.ring
  const a = Math.atan2(Z - z, X - x), u = Math.cos(a), v = Math.sin(a)
  const local = position.slice(), glass = []
  for (let i = 0; i < local.length; i += 3) {
    const dx = local[i] - x * TILE / 4096, dz = local[i + 2] - z * TILE / 4096
    const p = [u * dx + v * dz, local[i + 1] + 0.68, -v * dx + u * dz]
    local.set(p, i)
    if (detail[i + 2] > 9.125) glass.push(p)
  }
  const at = indexSurface(local, index)
  const check = (x, depth, expected) => {
    const actual = at(x, -depth, -2)
    assert.ok(Math.abs(actual - expected) < 0.055, `${x}, ${depth}: ${actual} vs ${expected}`)
  }
  check(5, 1.5, 12.07)
  check(5, 4, 13.29)
  check(5, 6.2, 12.26)
  check(12, 7.55, 17.83)
  check(12, 10, 15.16)
  check(12, 17.5, 13.42)
  check(6, 11.1, 13.98)
  check(7.7, 15.6, 12.26)
  check(2, 17.7, -2)
  check(12, -1, 1.9)
  check(12, -4.64, 0.16)
  for (const [x, h] of [[5, 5.91], [12.65, 6.25], [20.3, 9.23]]) {
    assert.ok(glass.some(([u, y, z]) => Math.abs(u - x) < 1.1 && Math.abs(y - h) < 0.02 && z < -0.1))
  }
})

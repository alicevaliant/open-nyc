import { test } from 'node:test'
import assert from 'node:assert/strict'
import { meshProbe, outwardPoints, packHouse } from '../../../support/house-mesh.js'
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

test('Pacific Library: the stone peak cuts into the fanlight above the scrolled jambs', () => {
  const { position, index, detail } = packHouse(draw, spec)
  const probe = meshProbe(outwardPoints(position, spec.ring), index, detail)
  const front = (offset, height) => probe([12.65 + offset, height, 1], [0, 0, -1])
  assert.ok(front(0.05, 5.01).z > 0.12) // raised medallion
  for (const s of [-1, 1]) {
    // Sample between grille bars: same height, stone in the middle, glass near the ends.
    assert.ok(front(s * 0.49, 4.91).z > 0.1)
    assert.ok(front(s * 1.06, 4.91).kind > 9.125)
    assert.ok(front(s * 0.49, 5.44).kind > 9.125)
    // The lintel must leave the bottom of the inscription visible from the curb.
    const eye = [15.85, 1.68, 7.25], aim = [12.65 + s * 0.96, 4.325, 0.119]
    assert.ok(probe(eye, aim.map((v, i) => v - eye[i])).z < 0.13)
    assert.ok(front(s * 1.01, 4.11).z > 0.31)
    assert.ok(front(s * 1.46, 2.36).z > 0.22)
    assert.ok(front(s * 1.46, 2.57).z < 0.18)
    const panel = front(s * 0.39, 2.6)
    assert.equal(panel.kind, 0)
    assert.ok(panel.z < front(s * 0.39, 2.8).z - 0.04)
    assert.ok(front(s * 0.39, 3.05).kind > 9.125)
  }
})

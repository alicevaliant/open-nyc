import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Batch } from '../../../src/tiles.js'
import { TILE } from '../../../src/geo.js'
import { indexSurface } from '../../../src/surfaces.js'
import { draw } from '../../../src/houses/bronx/2083193.js'
import spec from '../../../surveys/2083193.json' with { type: 'json' }

test('Church of the Mediator: nave slopes, stepped roofline, distant tower and recessed lancet', () => {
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
  check(1.77, 2.2, 6.22)
  check(-3.1, 15, 14.77)
  check(4.1, 16, 15.56)
  check(-1.06, 45, 17.1)
  check(4.9, 38.6, 23.56)
  check(6.46, 38.6, 25.23)
  check(9.1, 15, -2)
  assert.ok(glass.some(([x, y, z]) => Math.abs(x - 1.35) < 0.1 && y > 14.67 && z < -4.5))
  assert.ok(glass.every(([, y]) => y >= 6.52 && y <= 14.7))
})

test('Mediator: four-lobed crown above five lights and a splayed entrance', () => {
  const m = new Batch()
  draw(m, spec)
  const { position, index } = m.pack()
  // Read frontmost depth from the packed mesh, centering each wall separately.
  function section([x, z], [X, Z]) {
    const span = Math.hypot(X - x, Z - z), u = (X - x) / span, v = (Z - z) / span
    const local = position.slice()
    for (let i = 0; i < position.length; i += 3) {
      const dx = position[i] - (x + X) * TILE / 8192, dz = position[i + 2] - (z + Z) * TILE / 8192
      local.set([u * dx + v * dz, -v * dx + u * dz, position[i + 1] + 0.68], i)
    }
    const depth = indexSurface(local, index)
    return (x, y, expected) => {
      const actual = depth(x, y)
      assert.ok(Math.abs(actual - expected) < 0.01, `${x}, ${y}: ${actual} vs ${expected}`)
    }
  }
  const window = section(spec.ring[18], spec.ring[3])
  for (const x of [-1.434, -0.478, 0.478, 1.434]) window(x, 9, 0.018)
  for (let i = -2; i <= 2; i++) window(i * 0.956 + 0.18, 9, -0.28)
  window(0, 11.79, 0.018)
  for (const s of [-1, 1]) {
    window(s * 0.35, 13.54, -0.28)
    window(0, 13.54 + s * 0.35, -0.28)
    for (const t of [-1, 1]) window(s * 0.25, 13.54 + t * 0.25, -0.045)
  }
  const entry = section(spec.ring[0], spec.ring[1])
  entry(0.2, 1.9, -0.59)
  entry(0.93, 1.9, -0.26)
  entry(1.27, 1.9, 0.26)
  entry(0, 4.36, 0.26)
})

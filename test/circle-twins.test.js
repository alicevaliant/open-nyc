import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Batch } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { shells, twins } from '../src/circle-twins.js'
import parts from '../surveys/circle-parts.json' with { type: 'json' }

const site = parts.filter((p) => p.bin === 1026318)
function mesh(number) {
  const m = new Batch()
  twins(
    m,
    site.find((p) => p.part === number),
  )
  return m
}

test('only the two separate parallelograms reach the lanterns, not the enclosing site', () => {
  assert.deepEqual(
    site.map((p) => p.part).sort((a, b) => a - b),
    Object.keys(shells).map(Number),
  )
  assert.equal(shells[82].top, 0)
  assert.equal(mesh(82).indices.length, 0)
  const tall = site.filter((p) => shells[p.part].top > 200)
  assert.deepEqual(
    tall.map((p) => p.part),
    [83, 84],
  )
  for (const { part } of tall) {
    const m = mesh(part)
    assert.equal(shells[part].top, 228)
    // Five lit seams per lantern face, on two faces per tower.
    assert.equal(m.detail.filter((v, i) => i % 3 === 2 && v === 9).length, 2 * 5 * 4)
  }
  assert.equal(shells[80].top, shells[81].top)
  assert.ok(shells[80].top > 180)
})

test('the cable wall occupies 26 m on the recessed 59th Street axis and projects a canopy', () => {
  const m = mesh(33),
    r = site.find((p) => p.part === 33).r
  const [x, z] = r[24],
    dx = r[23][0] - x,
    dz = r[23][1] - z
  const d = Math.hypot(dx, dz),
    unit = TILE / 4096
  const extents = [],
    cables = new Set()
  for (let i = 0; i < m.pos.length; i += 3) {
    const u = m.pos[i] - x * unit,
      v = m.pos[i + 2] - z * unit
    const along = (u * dx + v * dz) / d,
      out = (v * dx - u * dz) / d
    if (out > 2 && m.pos[i + 1] < 6) extents.push(along)
    if (Math.abs(out - 0.24) < 0.001 && m.pos[i + 1] === 40) cables.add(along)
  }
  assert.equal(cables.size, 2 * 20) // two edges on each inner upright
  const a = Math.min(...extents),
    b = Math.max(...extents)
  assert.ok(Math.abs(b - a - 26) < 0.001)
  assert.ok(Math.abs(a + b - d * unit) < 0.001)
})

test('detail triangles are finite, non-collapsed after packing, and fit the site budget', () => {
  const m = new Batch()
  for (const p of site) twins(m, p)
  const { position, detail, index } = m.pack()
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length / 3 < 13000)
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i] * 3,
      b = index[i + 1] * 3,
      c = index[i + 2] * 3
    const delta = (n) => [0, 1, 2].map((j) => position[n + j] - position[a + j])
    const [x, y, z] = delta(b),
      [u, v, w] = delta(c)
    assert.ok(Math.hypot(y * w - z * v, z * u - x * w, x * v - y * u) > 0)
  }
})

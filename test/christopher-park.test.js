import assert from 'node:assert/strict'
import test from 'node:test'
import { christopherPark } from '../src/christopher-park.js'
import { Batch } from '../src/tiles.js'
import { indexSurface } from '../src/surfaces.js'

const m = new Batch()
christopherPark(m)
const { position, index, tint, detail } = m.pack()
const top = indexSurface(position, index)
const walk = indexSurface(position, m.walkIndex)
const paved = (h) => Math.abs(h + 0.665) < 0.001

test('Christopher Park stays on the island and preserves the existing canopy', () => {
  assert.ok(!m.trees?.length)
  assert.equal(position.length, tint.length)
  assert.equal(detail.length, position.length)
  assert.ok(position.every(Number.isFinite))
  assert.ok(index.length / 3 < 24000)
  assert.ok(index.every((i) => i * 3 + 2 < position.length))
  // One-way centre lines from 14/4824/6158. Keep the apron beyond the 3.5 m half road and curb.
  for (const [a, b, c, d] of [
    [107.72, -2191.01, 175.61, -2204.14],
    [193.26, -2198.71, 111.79, -2162.05],
    [101.38, -2177.89, 111.79, -2162.05],
    [92.33, -2187.84, 101.38, -2177.89],
  ]) {
    const dx = c - a,
      dz = d - b
    for (let i = 0; i < position.length; i += 3) {
      if (position[i + 1] > 4) continue
      const x = position[i] - a,
        z = position[i + 2] - b
      const t = Math.max(0, Math.min(1, (x * dx + z * dz) / (dx * dx + dz * dz)))
      assert.ok(Math.hypot(x - dx * t, z - dz * t) > 3.9)
    }
  }
})

test('three gate openings and the entire visible fence remain passable on the brick deck', () => {
  for (const [x, z, dx, dz, arch] of [
    [113.22, -2178.01, 0.57, 0.82, true],
    [130.63, -2190.4, 0.98, -0.19, false],
    [135.78, -2179.32, 0.91, -0.42, false],
  ]) {
    for (const t of [-0.65, 0, 0.65]) {
      const X = x + t * dx,
        Z = z + t * dz
      assert.ok(paved(walk(X, Z)))
      // Hanging foliage catches the vertical probe on only part of the arch.
      const roof = top(X, Z)
      assert.ok(paved(roof) || (arch && roof > 1.8))
    }
  }
  assert.ok(top(113.22, -2178.01) > 1.8)
  for (const [x, z] of [
    [129.36, -2190.1],
    [114.16, -2176.66],
    [136.77, -2179.8],
  ]) {
    assert.ok(top(x, z) > 1.4)
    assert.ok(paved(walk(x, z)))
  }
  assert.ok(paved(top(131.4, -2182.1)))
})

test('two standing figures and two seated figures precede the bronze and the separate flagpole', () => {
  for (const [x, z, h] of [
    [125.19, -2184.03, 1.8],
    [125.96, -2184.26, 1.76],
    [126.52, -2185.98, 1.38],
    [127.18, -2186.115, 1.34],
    [144.36, -2189.16, 3.63],
    [174.2, -2198.42, 12.96],
  ]) {
    assert.ok(Math.abs(top(x, z) - walk(x, z) - h) < 0.065)
  }
})

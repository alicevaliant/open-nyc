import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Batch } from '../../../src/tiles.js'
import { drawStudy } from '../../../src/study.js'
import { TILE } from '../../../src/geo.js'
import { indexSurface } from '../../../src/surfaces.js'
import spec from '../../../surveys/3332518.json' with { type: 'json' }

function localMesh() {
  const mesh = new Batch()
  drawStudy(mesh, spec)
  const { position, index, detail } = mesh.pack()
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 12000 * 3)
  const [[x0, z0], [x1, z1]] = spec.ring
  const span = Math.hypot(x1 - x0, z1 - z0)
  const u = (x1 - x0) / span, v = (z1 - z0) / span
  for (let i = 0; i < position.length; i += 3) {
    const x = position[i] - x0 * TILE / 4096, z = position[i + 2] - z0 * TILE / 4096
    position.set([u * x + v * z, position[i + 1] + 0.68, u * z - v * x], i)
  }
  return { position, index, detail }
}

test('Fulton and Hoyt: curved window stacks, deck, raised groups and balcony', () => {
  const { position, index, detail } = localMesh()
  for (const sill of [14.18, 17.9, 21.56, 25.32]) {
    const sectors = new Set()
    for (let i = 0; i < position.length; i += 3) {
      if (detail[i + 2] <= 9.125 || Math.abs(position[i + 1] - sill) > 0.03) continue
      const x = position[i] - 27.3, z = position[i + 2] + 6.4
      if (x > 0 && z > 0) {
        assert.ok(Math.abs(Math.hypot(x, z) - 6.3) < 0.15)
        sectors.add(Math.floor(Math.atan2(x, z) * 6 / Math.PI))
      }
    }
    assert.deepEqual(sectors, new Set([0, 1, 2]))
  }
  const at = indexSurface(position, index)
  function check(x, z, h) {
    assert.ok(Math.abs(at(x, z) - h) < 0.05, `${x},${z}: ${at(x, z)} vs ${h}`)
  }
  check(7, -4.52, 32.45)
  check(12, -9.1, 38.37)
  check(6, -19.18, 41.91)
  check(30, -25.72, 37.14)
  check(29.01, -10.2, 36.6)
  check(21.52, 0.73, 10.34)
  assert.equal(at(43, 18.5, -2), -2)
})

test('each corner sash sits behind stone and the ribbed belts project past the upper lights', () => {
  const { position, index } = localMesh()
  const face = new Float32Array(position.length)
  for (const angle of [15, 45, 75]) {
    const t = angle * Math.PI / 180, u = Math.cos(t), v = Math.sin(t)
    // Rotate each corner wall to look straight down its normal.
    for (let i = 0; i < position.length; i += 3) {
      const x = position[i] - 27.3, z = position[i + 2] + 6.4
      face.set([u * x - v * z, v * x + u * z, position[i + 1]], i)
    }
    const depth = indexSurface(face, index)
    const stone = depth(0.4, 13.4), sash = depth(0.4, 11.6)
    assert.ok(stone - sash > 0.15 && stone - sash < 0.23)
    assert.ok(depth(0.14, 11.6) > sash + 0.02) // centre stile
    assert.ok(Math.abs(depth(0.14, 12.6) - sash) < 0.01) // unsplit transom
    for (const y of [16.7, 20.49, 24.17]) {
      assert.ok(depth(0.4, y) - depth(0.4, y - 1) > 0.13)
    }
  }
})

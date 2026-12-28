import test from 'node:test'
import assert from 'node:assert/strict'
import { low } from '../src/low.js'
import { indexSurface } from '../src/surfaces.js'
import { stride } from '../src/walk.js'

const mesh = low(),
  surface = indexSurface(mesh.position, mesh.index)
const yaw = (29 * Math.PI) / 180,
  c = Math.cos(yaw),
  s = Math.sin(yaw)
function point(x, d) {
  return { x: 3549.49 + x * c - d * s, z: -10501.25 + x * s + d * c }
}
function height(x, d) {
  const p = point(x, d)
  return surface(p.x, p.z)
}

test('Low Library and plaza fit the landmark budget, including the luminous standards', () => {
  const { position, index, tint, detail } = mesh
  // Includes five lines of curved attic inscription.
  assert.ok(index.length / 3 < 20500)
  assert.equal(index.length % 3, 0)
  assert.equal(position.length, tint.length)
  assert.equal(position.length, detail.length)
  assert.ok(position.every(Number.isFinite))
  assert.ok(index.every((i) => i * 3 < position.length))
  assert.ok(detail.every(Number.isFinite))
  assert.ok(detail.some((n, i) => i % 3 === 2 && n === 9))
  assert.ok(height(0, 0) > 45)
  assert.ok(surface(3524.33, -10455.86) > 8) // mapped Alma Mater
  assert.ok(Math.abs(surface(3503.92, -10419.04) + 0.68) < 0.001)
  assert.equal(height(0, 96), -Infinity)
})

test('Four separate flights connect College Walk to the portico on both sides of Alma Mater', () => {
  for (const x of [-3, 3]) {
    const walker = { ...point(x, 94), yaw, y: 1 },
      end = point(x, 36.5)
    let steps = 0
    for (let i = 0; i < 230; i++) {
      const prev = walker.y
      stride(walker, surface, 1, 0, 0.25)
      if (walker.y - prev > 0.1) steps++
    }
    assert.equal(steps, 56)
    assert.ok(Math.hypot(walker.x - end.x, walker.z - end.z) < 0.01)
    assert.ok(Math.abs(walker.y - 9.9) < 0.001)
    assert.ok(height(x, 35.5) > 20)
  }
})

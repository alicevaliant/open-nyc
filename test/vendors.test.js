import assert from 'node:assert/strict'
import test from 'node:test'
import { Batch } from '../src/tiles.js'
import { boxes, cart } from '../src/vendors.js'

for (const [mesh, budget, width, height, depth] of [
  [cart, 650, 2.25, 3.15, 1.55],
  [boxes, 260, 1.65, 1.3, 0.65],
]) {
  test(`${mesh.name} appends a grounded, lit, bounded vendor mesh`, () => {
    const m = new Batch()
    m.vertex(0, 0, 0, 0)
    mesh(m)
    const { position, detail, index, tint } = m.pack()
    assert.ok(index.length > 0 && index.length % 3 === 0 && index.length <= 3 * budget)
    assert.equal(position.length, detail.length)
    assert.equal(position.length, tint.length)
    assert.ok(position.every(Number.isFinite))
    assert.ok(detail.every((d, i) => i % 3 !== 2 || d === 0))
    const lights = detail.slice(3).filter((_, i) => i % 3 === 1)
    assert.ok(lights.every((l) => l > 0 && l < 1.25))
    assert.ok(Math.min(...lights) < 0.7 && Math.max(...lights) > 1.05)
    assert.ok(index.every((i) => i > 0 && i * 3 < position.length))
    assert.equal(new Set(index).size, position.length / 3 - 1)
    const coords = [0, 1, 2].map((axis) => position.slice(3).filter((_, i) => i % 3 === axis))
    assert.ok(coords[0].every((x) => Math.abs(x) <= width / 2))
    assert.equal(Math.min(...coords[1]), 0)
    assert.ok(Math.max(...coords[1]) < height)
    assert.ok(Math.max(...coords[2]) - Math.min(...coords[2]) <= depth)
    for (let i = 0; i < index.length; i += 3) {
      const [a, b, c] = Array.from(index.slice(i, i + 3), (k) => k * 3)
      const u = position.slice(b, b + 3).map((q, j) => q - position[a + j])
      const v = position.slice(c, c + 3).map((q, j) => q - position[a + j])
      assert.ok(
        Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) >
          1e-8,
      )
    }
  })
}

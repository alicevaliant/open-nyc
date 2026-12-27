import assert from 'node:assert/strict'
import test from 'node:test'
import { Vector3 } from 'three'
import { Batch } from '../src/tiles.js'
import { indexSurface } from '../src/surfaces.js'
import { ferries } from '../src/ferries.js'

const fleet = new Batch()
ferries(fleet)
const { position, tint, detail, index } = fleet.pack()
const surface = indexSurface(position, index)

test('the fleet fits the harbor draw with solid triangles and short, low crests', () => {
  assert.ok(index.length / 3 <= 2250)
  assert.equal(position.length, detail.length)
  assert.equal(position.length, tint.length)
  const vertex = (i) => new Vector3().fromArray(position, index[i] * 3)
  for (let i = 0; i < index.length; i += 3) {
    const a = vertex(i),
      b = vertex(i + 1),
      c = vertex(i + 2)
    if (Math.max(a.y, b.y, c.y) < 1) {
      assert.ok(Math.min(a.y, b.y, c.y) > 0 && Math.max(a.y, b.y, c.y) < 0.35)
      assert.ok(Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)) < 21)
    }
    assert.ok(b.sub(a).cross(c.sub(a)).length() > 1e-5)
  }
})

test('each ferry keeps a landable bow and pilothouse, red to port, green to starboard and foam astern', () => {
  for (const [x, z, angle, k, bridge, roof] of [
    [-497, 1720, -1.97, 1.07, 19, 16.45],
    [-1300, 1630, 0.78, 0.63, 10, 12.25],
    [-1420, 760, 1.24, 0.52, 10, 12.25],
    [102, 1318, 2.68, 0.64, 10, 12.25],
    [-2005, 2220, 2.64, 0.74, 10, 12.25],
  ]) {
    const c = Math.cos(angle),
      s = Math.sin(angle)
    const height = (a, b) => surface(x + k * (c * a - s * b), z + k * (s * a + c * b), -2)
    assert.ok(Math.abs(height(30, 0) - 4 * k) < 1e-4)
    assert.ok(Math.abs(height(bridge, 0) - roof * k) < 1e-4)
    assert.equal(height(40, 0), -2)
    const lights = new Set()
    for (let i = 0; i < position.length; i += 3) {
      if (detail[i + 2] !== 9) continue
      const dx = position[i] - x,
        dz = position[i + 2] - z
      if (Math.hypot(dx, dz) > 32 * k) continue
      const b = dz * c - dx * s
      const [r, g] = tint.subarray(i, i + 2)
      if (r > 2 * g && b < 0) lights.add('port')
      if (g > 2 * r && b > 0) lights.add('starboard')
    }
    assert.equal(lights.size, 2)
    for (const side of [-1, 1]) {
      assert.ok(height(-38, side * 4) > 0)
      assert.ok(height(-56, side * 17) > 0)
      assert.equal(height(-56, side * 10), -2)
    }
  }
})

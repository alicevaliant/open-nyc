import assert from 'node:assert/strict'
import test from 'node:test'
import { shellFor } from '../src/inventory.js'
import { oculus, underOculus } from '../src/oculus.js'
import { indexSurface } from '../src/surfaces.js'

const { index, position, tint, detail } = oculus()
const surface = indexSurface(position, index)
const c = Math.cos((39 * Math.PI) / 180),
  s = Math.sin((39 * Math.PI) / 180)
const point = (u, v) => [-634.1 + u * c - v * s, 268.6 + u * s + v * c]
const height = (u, v) => surface(...point(u, v))
const clear = (u, v) => underOculus(...point(u, v))

test('only the mapped hub massing is replaced; the skylight follows the arch', () => {
  const replace = shellFor('4823,6160')
  assert.equal(replace(2780336062, { x: 2628, y: 515 }, 4096), oculus)
  assert.equal(replace(2780336062, { x: 2628, y: 516 }, 4096), null)
  assert.equal(replace(2780336072, { x: 2628, y: 515 }, 4096), null)
  assert.ok(surface(-634.1, 268.6) > 28 && surface(-634.1, 268.6) < 29)
  for (const side of [-1, 1]) {
    assert.ok(height(side * 30, 0) > 20 && height(side * 30, 0) < 23)
    assert.ok(height(side * 46, 0) > 9 && height(side * 46, 0) < 12)
    assert.equal(height(side * 56, 0), -Infinity)
  }
})

test('one finite, indexed and luminous shell, with no collapsed triangles', () => {
  assert.equal(index.length % 3, 0)
  assert.ok(index.length < 18000 * 3)
  assert.equal(position.length, tint.length)
  assert.equal(position.length, detail.length)
  assert.ok(position.every(Number.isFinite))
  assert.ok(index.every((v) => 3 * v < position.length))
  assert.ok(detail.every((v, i) => Number.isFinite(v) && (i % 3 !== 2 || v === 0 || v === 9)))
  assert.ok(detail.some((v, i) => i % 3 === 2 && v === 9))
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i] * 3,
      b = index[i + 1] * 3,
      d = index[i + 2] * 3
    const u = (j) => position[b + j] - position[a + j]
    const v = (j) => position[d + j] - position[a + j]
    const cross = (j, k) => u(j) * v(k) - v(j) * u(k)
    assert.ok(Math.hypot(cross(0, 1), cross(1, 2), cross(2, 0)) > 1e-6)
  }
})

test('57 individual cantilevers on each side with open air between the tips', () => {
  for (const side of [-1, 1]) {
    for (let i = -28; i <= 28; i++) {
      const u = i * 1.65
      const v = side > 0 ? 30 - 0.215 * u : -37 - 0.28 * u
      assert.ok(height(u, v) > 20)
      assert.ok(clear(u, v))
      assert.equal(height(u + 0.7, v), -Infinity)
    }
  }
  assert.ok(height(0, -38) > 49 && height(0, -38) < 52)
  assert.ok(height(0, 31) > 47 && height(0, 31) < 50)
  // Edges of 3 WTC and the north tower in the bundled vector tile.
  for (const [x, z] of [
    [-649.47, 300.52],
    [-603.76, 323.61],
    [-638.16, 216.34],
  ]) {
    assert.equal(surface(x, z), -Infinity)
    assert.ok(!underOculus(x, z))
  }
})

test('walking at grade beneath the wings and end hoods stops at railings and doors', () => {
  for (const side of [-1, 1]) {
    assert.ok(!clear(0, 14 * side))
    assert.ok(clear(0, 20 * side))
    assert.ok(height(0, 20 * side) > 35)
    for (let i = 0; i <= 30; i++) {
      const u = (52.4 + 0.1 * i) * side
      assert.ok(clear(u, 0) || height(u, 0) === -Infinity)
    }
    assert.ok(!clear(side * 52, 0))
    assert.ok(!clear(side * 52, 3.5))
    assert.ok(height(side * 52, 3.5) > 3)
  }
})

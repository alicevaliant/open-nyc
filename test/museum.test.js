import assert from 'node:assert/strict'
import test from 'node:test'
import { museum } from '../src/museum.js'
import { indexSurface } from '../src/surfaces.js'

const { index, position, tint, detail } = museum()
const height = indexSurface(position, index)

test('Museum is a finite packed detail mesh within its tile budget', () => {
  assert.ok(index.length <= 18000 * 3)
  assert.equal(index.length % 3, 0)
  assert.equal(position.length, tint.length)
  assert.equal(position.length, detail.length)
  assert.ok(position.every(Number.isFinite))
  assert.ok(detail.every(Number.isFinite))
  assert.ok(index.every((i) => i * 3 < position.length))
  assert.ok(detail.some((n, i) => i % 3 === 2 && n === 9))
  const edge = (a, b, k) => position[index[a] * 3 + k] - position[index[b] * 3 + k]
  for (let i = 0; i < index.length; i += 3) {
    const u = (k) => edge(i, i + 1, k)
    const v = (k) => edge(i, i + 2, k)
    const cross = (a, b) => u(a) * v(b) - v(a) * u(b)
    assert.ok(Math.hypot(cross(0, 1), cross(1, 2), cross(2, 0)) > 1e-7)
  }
})

test('Pavilion falls toward Greenwich Street with a raised light well and low ticket wing', () => {
  assert.ok(height(-761, 266) > 20)
  assert.ok(height(-721, 289) > 17 && height(-721, 289) < 19)
  assert.ok(height(-744, 279) > 22 && height(-744, 279) < 23)
  assert.ok(height(-724, 260) > 2 && height(-724, 260) < 3)
  assert.equal(height(-782, 202), -Infinity)
  assert.equal(height(-774, 326), -Infinity)
})

test('Two opposing 1 stairways along Greenwich stay outside the memorial pools', () => {
  for (const [x, z] of [
    [-724.15, 325.87],
    [-728.68, 341.26],
  ]) {
    assert.ok(height(x, z) > 2)
  }
  assert.equal(height(-726.4, 333.6), -Infinity)
})

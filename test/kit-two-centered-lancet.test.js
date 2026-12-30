import test from 'node:test'
import assert from 'node:assert/strict'
import { twoCenteredLancet } from '../src/kit/two-centered-lancet.js'

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-12, `${a} vs ${b}`)

test('equal angles: each half of an equilateral arch turns through 60 degrees', () => {
  const rise = Math.sqrt(3)
  const { points, radius } = twoCenteredLancet({ halfSpan: 1, rise, segments: 2 })
  near(radius, 2)
  assert.equal(points.length, 3)
  assert.deepEqual(points[0], [1, 0])
  near(points[1][0], Math.sqrt(3) - 1)
  near(points[1][1], 1)
  assert.deepEqual(points[2], [0, rise])
})

test('equal heights: the shoulder stays on the jamb circle, not a quadratic', () => {
  const { points, radius } = twoCenteredLancet({ halfSpan: 1, rise: 2, segments: 4, spacing: 'height' })
  assert.equal(radius, 2.5)
  assert.deepEqual(points.map(([, y]) => y), [0, 0.5, 1, 1.5, 2])
  assert.deepEqual(points[3], [0.5, 1.5])
  for (const [x, y] of points) near(Math.hypot(x + 1.5, y), radius)
})

test('a two-centered lancet must be pointed and have an interior station', () => {
  const arch = { halfSpan: 1, rise: 2, segments: 8 }
  for (const invalid of [{ halfSpan: 0 }, { halfSpan: '1' }, { rise: 1 }, { rise: 0.9 }, { rise: Infinity },
    { segments: 1 }, { segments: 2.5 }, { spacing: 'width' }]) {
    assert.throws(() => twoCenteredLancet({ ...arch, ...invalid }))
  }
})

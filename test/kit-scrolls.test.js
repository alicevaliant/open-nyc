import test from 'node:test'
import assert from 'node:assert/strict'
import { ironScroll } from '../src/kit/scrolls.js'

test('a clockwise tube path starts above centre and returns at half radius', () => {
  const path = ironScroll({ radius: 2, segments: 4, start: Math.PI / 2, sweep: -2 * Math.PI, taper: 0.5 },
    (cos, sin, r) => [4 + r * cos, 3 + 0.5 * r * sin])
  const expected = [[4, 4], [5.75, 3], [4, 2.25], [2.75, 3], [4, 3.5]]
  assert.equal(path.length, expected.length)
  for (const [i, [y, z]] of path.entries()) {
    assert.ok(Math.abs(y - expected[i][0]) < 1e-12)
    assert.ok(Math.abs(z - expected[i][1]) < 1e-12)
  }
})

test('the two edges of a grille keep their radial separation past a full turn', () => {
  const strip = ironScroll({ radius: 1, segments: 5, sweep: 5 * Math.PI / 2, taper: 0.75 }, (cos, sin, r) => {
    const point = t => [-cos * t, sin * t]
    return [point(r), point(r + 0.125)]
  })
  assert.deepEqual(strip[0], [[-1, 0], [-1.125, 0]])
  assert.equal(strip[1][0][1], 0.85)
  assert.equal(strip[5][0][1], 0.25)
  for (const [[x, y], [u, v]] of strip) assert.ok(Math.abs(Math.hypot(x - u, y - v) - 0.125) < 1e-12)
})

test('invalid scrolls are rejected before the first station', () => {
  const spiral = { radius: 1, segments: 12, sweep: 6, taper: 0.8 }
  let count = 0
  for (const bad of [{ segments: 0 }, { segments: 2.5 }, { radius: 0 }, { taper: 1.1 }, { sweep: NaN }]) {
    assert.throws(() => ironScroll({ ...spiral, ...bad }, () => count++), /scroll/)
  }
  assert.equal(count, 0)
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { Batch } from '../src/batch.js'
import { cantedOriel } from '../src/kit/oriel.js'
import { rowFrame } from '../src/row-frame.js'

test('oriel: fractions can overhang the cheeks, relief moves along facade z', () => {
  const corners = [[1, -1], [2, -0.5], [4, -0.5], [4.5, -1.5]]
  const points = []
  cantedOriel({}, { corners }, ({ point }, i) => {
    points.push([i, point(0, 2), point(1, 2), point(-0.25, 3, 0.125)])
  })
  assert.deepEqual(points, [
    [0, [1, 2, -1], [2, 2, -0.5], [0.75, 3, -1]],
    [1, [2, 2, -0.5], [4, 2, -0.5], [1.5, 3, -0.375]],
    [2, [4, 2, -0.5], [4.5, 2, -1.5], [3.875, 3, -0.125]],
  ])
})

test('oriel: flared glass meets across corners with a custom pediment between the front and right strips', () => {
  const actual = new Batch(), expected = new Batch()
  const frame = mesh => rowFrame(mesh, [15, 20], [31, 45], -0.68)
  const corners = [[-2, 0], [-1, 1], [1, 1], [2, 0]]
  const f = frame(actual), glass = 0x43515c, metal = 0xb68565
  cantedOriel(f, { corners, x: 5, flare: 0.5, sideLight: 0.82 }, ({ strip, point }, i) => {
    strip(0, 2, 1, 4, 0.5, glass, 9.375)
    if (i === 1) f.face([point(0, 4, 0.5), point(1, 4, 0.5), point(0.5, 5, 0.5)], metal)
  })
  const { face } = frame(expected)
  face([[2.5, 2, 0.5], [3.75, 2, 1.5], [3.75, 4, 1.5], [2.5, 4, 0.5]], glass, 9.375, 0.82)
  face([[3.75, 2, 1.5], [6.25, 2, 1.5], [6.25, 4, 1.5], [3.75, 4, 1.5]], glass, 9.375)
  face([[3.75, 4, 1.5], [6.25, 4, 1.5], [5, 5, 1.5]], metal)
  face([[6.25, 2, 1.5], [7.5, 2, 0.5], [7.5, 4, 0.5], [6.25, 4, 1.5]], glass, 9.375, 0.82)
  assert.deepEqual(actual.pack(), expected.pack())
})

test('oriel: reject incomplete or extra facets before drawing', () => {
  for (const n of [3, 5]) {
    const corners = Array.from({ length: n }, (_, i) => [i, 0])
    assert.throws(() => cantedOriel({}, { corners }, assert.fail), /four plan corners/)
  }
})

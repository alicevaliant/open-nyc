import { test } from 'node:test'
import assert from 'node:assert/strict'
import { museum, shells } from '../src/circle-museum.js'
import { Batch } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import parts from '../surveys/circle-parts.json' with { type: 'json' }

const part = parts.find((p) => p.part === 34),
  m = new Batch()
museum(m, part)
const { position, detail, index } = m.pack()

// Return (along, outward) in the frame of one reversed footprint edge.
function local(i, edge) {
  const [x, z] = part.r[edge + 1],
    [u, v] = part.r[edge],
    dx = position[i] - (x * TILE) / 4096,
    dz = position[i + 2] - (z * TILE) / 4096,
    h = Math.hypot(u - x, v - z)
  return [(dx * (u - x) + dz * (v - z)) / h, (dz * (u - x) - dx * (v - z)) / h]
}

test('museum details stay outside their five walls and below the existing cap', () => {
  assert.equal(part.bin, 1024910)
  assert.equal(shells[34].top, part.h)
  assert.ok(index.length / 3 < 6500)
  const edges = part.r
    .slice(1)
    .map(([x, z], i) => (Math.hypot(x - part.r[i][0], z - part.r[i][1]) * TILE) / 4096)
  for (let i = 0; i < position.length; i += 3) {
    assert.ok(position[i + 1] >= -0.681 && position[i + 1] <= 45)
    assert.ok(
      edges.some((length, edge) => {
        const [u, d] = local(i, edge)
        return u >= -0.001 && u <= length + 0.001 && d > 0 && d < 0.43
      }),
    )
  }
})

test('the dining band joins the two legs of the H across the bend, not the return walls', () => {
  function count(edge, sill, head, depth, topOnly = false) {
    let vertices = 0
    for (let i = 0; i < position.length; i += 3) {
      if (detail[i + 2] <= 9.125 || position[i + 1] < sill || position[i + 1] > head) continue
      const [u, d] = local(i, edge)
      if (u >= 0 && Math.abs(d - depth) < 0.001) vertices++
    }
    return vertices / (topOnly ? 2 : 4)
  }
  const panes = (edge) => count(edge, 36, 40.2, 0.065)
  assert.deepEqual([1, 0, 4, 2].map(panes), [17, 3, 5, 13])
  assert.equal(count(1, 44, 45, 0.054, true) + count(0, 44, 45, 0.054, true), 13)
  assert.equal(count(1, 4.25, 24.1, 0.062) + count(0, 4.25, 24.1, 0.062), 4)
})

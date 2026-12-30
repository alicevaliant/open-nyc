import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Batch } from '../../../src/tiles.js'
import { TILE } from '../../../src/geo.js'
import { indexSurface } from '../../../src/surfaces.js'
import { draw } from '../../../src/houses/manhattan/1077426.js'
import spec from '../../../surveys/1077426.json' with { type: 'json' }

function mesh(edge) {
  const m = new Batch()
  draw(m, spec)
  const { position, detail, index } = m.pack()
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  const [a, b] = spec.ring.slice(edge, edge + 2)
  const dx = b[0] - a[0], dz = b[1] - a[1], length = Math.hypot(dx, dz)
  const panes = []
  for (let i = 0; i < position.length; i += 3) {
    const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
    const p = [(dx * x + dz * z) / length, position[i + 1] + 0.68, (dx * z - dz * x) / length]
    if (detail[i + 2] > 9.125) panes.push(p)
    position.set(p, i)
  }
  return { at: indexSurface(position, index), panes }
}

test('11 Warren: falling main roof, west rise, lower rear leg and separate high returns', () => {
  const { at } = mesh(1)
  for (const [x, z, h] of [
    [3, -4, 37.53], [27, -4, 36.57], [45, -10, 40.07], [34, -19, 17.08],
    [5, -13, 43.38], [13, -10, 40.19],
  ]) assert.ok(Math.abs(at(x, z) - h) < 0.02, `${x},${z}: ${at(x, z)}`)
  assert.equal(at(17, -20, -2), -2)
})

test('11 Warren: seven levels of triple lights on Broadway and paired doubles on Warren', () => {
  for (const [edge, lights] of [[0, 6], [1, 28]]) {
    const { panes } = mesh(edge)
    const front = panes.filter(([, y, z]) => y > 7 && Math.abs(z - 0.038) < 0.002)
    assert.equal(front.length, 7 * lights * 4)
    for (const sill of [7.17, 11.99, 17.03, 20.83, 24.64, 29.21, 32.54]) {
      const row = front.filter(([, y]) => Math.abs(y - sill) < 0.002)
      assert.equal(row.length, lights * 2)
      assert.ok(Math.abs(Math.min(...row.map(p => p[0])) - (edge ? 1.12 : 2.28)) < 0.01)
    }
  }
})

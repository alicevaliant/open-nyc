import { test } from 'node:test'
import assert from 'node:assert/strict'
import { TILE } from '../../../src/geo.js'
import { Batch } from '../../../src/tiles.js'
import { drawStudy } from '../../../src/study.js'
import { indexSurface } from '../../../src/surfaces.js'
import spec from '../../../surveys/1015388.json' with { type: 'json' }

test('17 West 16th: bowed windows beside the flat entry, measured ridge and lower rear roof', () => {
  const batch = new Batch()
  drawStudy(batch, spec)
  const { position, detail, index } = batch.pack()
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 12000 * 3)
  const [a, b] = [spec.ring[0], spec.ring[3]]
  const dx = b[0] - a[0], dz = b[1] - a[1], span = Math.hypot(dx, dz)
  const glass = []
  for (let i = 0; i < position.length; i += 3) {
    const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
    const point = [(dx * x + dz * z) / span, position[i + 1] + 0.68, (dx * z - dz * x) / span]
    position.set(point, i)
    if (detail[i + 2] > 9.125) glass.push(point)
  }
  const top = indexSurface(position, index)
  function probe(x, z, h) {
    assert.ok(Math.abs(top(x, z) - h) < 0.025, `at ${x}, ${z}: ${top(x, z)} vs ${h}`)
  }
  probe(4.8, -1, 15.173)
  probe(4.8, -9.865, 16.69)
  probe(4.8, -14, 16.321)
  probe(4.8, -16.6, 10.792)
  probe(2.57, -16.5, 11.99)
  probe(6.27, -16.5, 12.55)
  probe(7.8, -1.1, 15.67)
  probe(2.96, -2, 15.61)
  for (const [left, out] of [[0.81, 0.438], [3.83, 0.95], [6.67, -0.21]]) {
    for (const h of [9.5, 12.93]) {
      assert.ok(glass.some(([x, y, z]) => Math.abs(x - left) < 0.01 && Math.abs(y - h) < 0.01 && Math.abs(z - out) < 0.034))
    }
  }
  for (let i = 0; i < 12; i++) probe(7.9, 3.66 - i * 0.254, 2.01 * (i + 1) / 12)
  assert.equal(top(4, 2.76, -2), -2)
})

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { TILE } from '../../../src/geo.js'
import { Batch } from '../../../src/tiles.js'
import { drawStudy } from '../../../src/study.js'
import { indexSurface } from '../../../src/surfaces.js'
import spec from '../../../surveys/1044180.json' with { type: 'json' }

test('Yorkville Library: stepped roof, paired raised strips, window reveals and right-hand stair', () => {
  const batch = new Batch()
  drawStudy(batch, spec)
  const { position, detail, index } = batch.pack()
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 12000 * 3)
  const [a, b] = [spec.ring[0], spec.ring[1]]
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
  probe(8, -1, 15.204)
  probe(8, -14, 15.435)
  probe(8, -17, 17.94)
  probe(8, -23, 18.16)
  probe(8, -26, 5.77)
  for (const x of [2.15, 5.3]) probe(x, -11, 17.02)
  probe(4, 0.08, 16.05)
  for (const center of [2.7, 5.98, 9.26]) {
    for (const [width, h, out] of [[1.04, 3.43, -0.52], [0.88, 9.96, -0.61], [0.62, 12.27, -0.61]]) {
      assert.equal(glass.filter(([x, y, z]) => Math.abs(y - h) < 0.01 &&
        Math.abs(z - out) < 0.01 && Math.abs(Math.abs(x - center) - width) < 0.01).length, 2)
    }
  }
  for (let i = 0; i < 5; i++) probe(9.26, 2.14 - 0.294 * i, 0.152 * (i + 1))
  assert.equal(top(5.98, 1.21, -2), -2)
})

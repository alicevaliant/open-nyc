import { test } from 'node:test'
import assert from 'node:assert/strict'
import { TILE } from '../../../src/geo.js'
import { indexSurface } from '../../../src/surfaces.js'
import { drawStudy } from '../../../src/study.js'
import { Batch } from '../../../src/tiles.js'
import spec from '../../../surveys/2083195.json' with { type: 'json' }

test('Kingsbridge: left spire and low right octagon, crossing and rear roofs, deep entry stair', () => {
  const batch = new Batch()
  drawStudy(batch, spec)
  const { position, index, detail } = batch.pack()
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length > 0 && index.length <= 36000)
  const [a, b] = spec.ring
  const dx = b[0] - a[0], dz = b[1] - a[1], length = Math.hypot(dx, dz)
  const local = position.slice(), glass = []
  for (let i = 0; i < position.length; i += 3) {
    const x = position[i] - a[0] * TILE / 4096, z = position[i+2] - a[1] * TILE / 4096
    const u = (dx * x + dz * z) / length, d = (dz * x - dx * z) / length
    const h = position[i+1] + 0.68
    local.set([u, h, d], i)
    if (detail[i+2] > 9.125) glass.push([u, h, d])
  }
  const at = indexSurface(local, index)
  const check = (x, d, h) => assert.ok(Math.abs(at(x, d) - h) < 0.04, `${x},${d}: ${at(x, d)} vs ${h}`)
  check(0.87, 2, 31.13)
  check(17.86, 2, 13.05)
  check(9.66, 20, 17.98)
  check(3, 20, 14.17)
  check(-1.7, 29.19, 13.72)
  check(20.8, 29.19, 13.72)
  check(9.41, 42, 15.8)
  check(16.1, 39.8, 18.32)
  check(-1.2, 22, 4.74)
  check(2, 42, 6.39)
  check(16, 42, 6.72)
  check(9.86, -1.46, 6.11)
  check(8.8, -2.05, 1.251)
  check(8.8, -4.4, 0.139)
  assert.equal(at(9, -4.7, -2), -2)
  assert.equal(glass.filter(([u,h]) => u < 2 && Math.abs(h-4.04)<0.01).length, 8)
  assert.ok(glass.some(([u,h,d]) => u > 13 && h > 12 && d < 0))
})

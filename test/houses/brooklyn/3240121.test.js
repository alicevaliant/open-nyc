import { test } from 'node:test'
import assert from 'node:assert/strict'
import { TILE } from '../../../src/geo.js'
import { indexSurface } from '../../../src/surfaces.js'
import { drawStudy } from '../../../src/study.js'
import { Batch } from '../../../src/tiles.js'
import spec from '../../../surveys/3240121.json' with { type: 'json' }

test('Lott House: shed, two gables, broken center slope and flanking chimneys', () => {
  const batch = new Batch()
  drawStudy(batch, spec)
  const { position, index, detail } = batch.pack()
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length > 0 && index.length <= 36000)
  const a = spec.ring[0], b = spec.ring[5]
  const dx = b[0] - a[0], dz = b[1] - a[1], length = Math.hypot(dx, dz)
  const local = position.slice(), glass = []
  for (let i = 0; i < position.length; i += 3) {
    const x = position[i] - a[0] * TILE / 4096, z = position[i+2] - a[1] * TILE / 4096
    const u = (dx * x + dz * z) / length, d = 1 + (dz * x - dx * z) / length
    const h = position[i+1] + 0.68
    local.set([u, h, d], i)
    if (detail[i+2] > 9.125) glass.push([u, h, d])
  }
  const at = indexSurface(local, index)
  const check = (x, d, h) => assert.ok(Math.abs(at(x, d) - h) < 0.02, `${x},${d}: ${at(x, d)} vs ${h}`)
  check(2, 3, 3.44)
  check(8, 5.13, 7.96)
  check(5.05, 5.15, 9.23)
  check(11.35, 6.18, 11.3)
  check(13, 4.07, 9.25)
  check(13, 6, 9.97)
  check(15.08, 0.53, 7.3)
  check(22, 5.15, 7.88)
  check(13, -0.75, 4.55)
  assert.equal(at(13, -2.3, -2), -2)
  const lights = glass.filter(([x]) => Math.abs(x - 4.36) < 0.015)
  assert.equal(lights.length, 8)
  assert.ok(lights.every(([, h]) => h > 4.45 && h < 5.25))
})

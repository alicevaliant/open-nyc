import { test } from 'node:test'
import assert from 'node:assert/strict'
import { TILE } from '../../../src/geo.js'
import { indexSurface } from '../../../src/surfaces.js'
import { drawStudy } from '../../../src/study.js'
import { Batch } from '../../../src/tiles.js'
import spec from '../../../surveys/3055495.json' with { type: 'json' }

test('Clinton Hill Library: recessed entry flanked by two narrow lights under a continuous low roof', () => {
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
  const check = (x, d, h) => assert.ok(Math.abs(at(x, d) - h) < 0.02, `${x},${d}: ${at(x, d)} vs ${h}`)
  check(10, 10, 3.9)
  check(24.3, 18.5, 5.9)
  check(26, 19, 5.08)
  check(10, 0.06, 4.13)
  check(15, 1, 0.17)
  check(15, 2.8, 4.13)
  check(20, -2.8, 4.13)
  check(25, -0.5, 4.13)
  assert.equal(at(15, -3.3, -2), -2)
  for (const depth of [0.2, 2.9, -2.49]) {
    assert.ok(glass.some(([, , d]) => Math.abs(d - depth) < 0.01))
  }
  assert.ok(glass.every(([, h]) => h <= 2.92))

  // Count the front screen by pairs of post edges. The other screen
  // recedes along the right wall, leaving the paired doors unobstructed.
  const front = [], right = []
  for (let i = 0; i < local.length; i += 3) {
    const x = local[i], y = local[i + 1], d = local[i + 2]
    if (Math.abs(y - 2.13) > 0.0005) continue
    if (x < 14.2 && Math.abs(d + 0.31) < 0.04) front.push(x)
    else if (Math.abs(x - 17.15) < 0.04) right.push(d)
    assert.ok(x < 14.2 || x > 17.1)
  }
  front.sort((a, b) => a - b)
  assert.equal(front.filter((x, i) => !i || x - front[i - 1] > 0.01).length, 2 * 19)
  assert.ok(Math.min(...right) < -0.8 && Math.max(...right) > 2.7)
  check(13.1, -0.31, 0.087)
  check(17.15, -0.85, 0.087)
})

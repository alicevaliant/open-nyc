import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Batch } from '../../../src/tiles.js'
import { drawStudy } from '../../../src/study.js'
import { TILE } from '../../../src/geo.js'
import { indexSurface } from '../../../src/surfaces.js'
import spec from '../../../surveys/1047699.json' with { type: 'json' }

test('1009 Park Avenue: split terrace, rear step, pavilion and arched street canopy', () => {
  const batch = new Batch()
  drawStudy(batch, spec)
  const { position, index, detail } = batch.pack()
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  const [a, b] = spec.ring
  const yaw = Math.atan2(b[1] - a[1], b[0] - a[0])
  const local = position.slice()
  for (let i = 0; i < local.length; i += 3) {
    const east = position[i] - (a[0] * TILE) / 4096
    const south = position[i + 2] - (a[1] * TILE) / 4096
    const x = east * Math.cos(yaw) + south * Math.sin(yaw)
    const d = east * Math.sin(yaw) - south * Math.cos(yaw)
    local.set([x, position[i + 1] + 0.68, d], i)
  }
  const at = indexSurface(local, index)
  const check = (x, d, h) => assert.ok(Math.abs(at(x, d) - h) < 0.05, `${x},${d}: ${at(x, d)} vs ${h}`)
  check(7, 1.3, 49.14)
  check(17, 1.3, 46.25)
  check(16, 6, 49.7)
  check(10, 17, 46.25)
  check(4.1, 17.5, 53.37)
  check(8.8, 7, 57.21)
  check(11, 9, 57.82)
  check(11.65, -2.5, 3.19)
  assert.equal(at(11.65, -4), -Infinity)
  const rows = new Set(), bays = new Set()
  for (let i = 0; i < local.length; i += 3) {
    if (detail[i + 2] <= 9 || local[i + 2] > 0.15 || local[i + 1] < 3) continue
    assert.ok(Math.abs(local[i + 2] - 0.14) < 0.002)
    if (local[i] < 3) rows.add(Math.round(local[i + 1] * 100))
    if (local[i + 1] > 40) bays.add(Math.round(local[i] * 10))
  }
  assert.equal(rows.size, 13 * 4)
  assert.equal(bays.size, 11 * 2)
})

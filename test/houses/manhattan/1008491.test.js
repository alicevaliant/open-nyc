import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Batch } from '../../../src/tiles.js'
import { drawStudy } from '../../../src/study.js'
import { TILE } from '../../../src/geo.js'
import { indexSurface } from '../../../src/surfaces.js'
import spec from '../../../surveys/1008491.json' with { type: 'json' }

test('330 Bowery: stepped roof behind Bond gable and two unaltered shop spans', () => {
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
  check(28, 2.5, 23.73)
  check(10, 1, 24.1)
  check(16.3, 2, 26.25)
  check(14, 3, 25.44)
  check(13, 6, 26.8)
  check(19, 5.5, 25.92)
  check(31, -0.29, 24.31)
  check(16.3, -0.495, 26.25)
  let archedLights = 0
  for (let i = 0; i < local.length; i += 3) {
    const x = local[i], y = local[i + 1], d = local[i + 2]
    if (detail[i + 2] === 9.25 && y > 22.42) archedLights++
    if (y > 4.34) continue
    // The lower western Bond shop ends near x=4.67; keep its wall plane.
    if (x < 4.75) assert.ok(d > -0.002)
    // Normal of the Bowery edge points toward the second display window.
    if (d > 0.1 && x > 30) assert.ok(x + d * 0.36425 < 33.02)
  }
  assert.ok(archedLights >= 28)
})

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Batch } from '../../../src/tiles.js'
import { drawStudy } from '../../../src/study.js'
import { TILE } from '../../../src/geo.js'
import { indexSurface } from '../../../src/surfaces.js'
import spec from '../../../surveys/3124536.json' with { type: 'json' }

test('419 McDonald: twin stacks on the short pitched front and two low rear levels', () => {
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
  check(16, 5.26, 11.62)
  check(15, 2.55, 9.77)
  check(7.5, 4, 12.73)
  check(26, 5.4, 12.73)
  check(-7, 22, 3.81)
  check(1, 6, 5.19)
  check(16, 22, 5.19)
  check(18.55, -0.5, 5.61)
  // Upper glazing shares a datum but the fourth bay is a portal below.
  const lights = new Set()
  for (let i = 0; i < local.length; i += 3) {
    if (detail[i + 2] === 9.25) lights.add(`${local[i].toFixed(2)},${local[i + 1].toFixed(2)}`)
  }
  assert.equal(lights.size, 44)
  assert.ok(lights.has('17.74,5.65') && lights.has('8.04,1.26'))
})

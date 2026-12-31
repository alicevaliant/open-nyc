import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Batch } from '../../../src/tiles.js'
import { drawStudy } from '../../../src/study.js'
import { TILE } from '../../../src/geo.js'
import { indexSurface } from '../../../src/surfaces.js'
import spec from '../../../surveys/3124536.json' with { type: 'json' }

function localMesh() {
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
  return { local, index, detail }
}

test('419 McDonald: twin stacks on the short pitched front and two low rear levels', () => {
  const { local, index, detail } = localMesh()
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

test('419 McDonald: six inset upper sashes, five below and a deeper entry in the fourth bay', () => {
  const { local, index } = localMesh()
  // Turn the west wall face up: the first surface seen from the street wins.
  for (let i = 0; i < local.length; i += 3) {
    const height = local[i + 1]
    local[i + 1] = -local[i + 2]
    local[i + 2] = height
  }
  const front = indexSurface(local, index)
  const check = (x, h, expected) => {
    const actual = front(x, h)
    assert.ok(Math.abs(actual - expected) < 0.01, `${x},${h}: ${actual} vs ${expected}`)
  }
  for (const x of [8.75, 11.8, 15.05, 18.4, 21.57, 24.68]) {
    check(x + 0.08, 6.65, -0.19) // through a light
    check(x, 6.47, -0.09) // meeting rail
    if (x !== 18.4) {
      check(x + 0.08, 2.75, -0.19)
      check(x, 4.01, 0.115) // projecting lintel
    }
  }
  check(18.55, 3.46, -0.68)
  check(18.55, 1.93, -0.64)
  check(19.9, 1.93, 0.48)
  check(10.26, 1.93, 0)
})

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Batch } from '../../../src/tiles.js'
import { drawStudy } from '../../../src/study.js'
import { TILE } from '../../../src/geo.js'
import { indexSurface } from '../../../src/surfaces.js'
import spec from '../../../surveys/3118485.json' with { type: 'json' }

test('Holy Innocents: crossed ridges, lower aisles and belfry above the west portals', () => {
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
  check(11, 12, 15.25)
  check(8, 14, 14.032)
  check(2, 11, 6.4)
  check(21, 10, 6.06)
  check(1, 35.66, 15.26)
  check(19, 26, 21.73)
  check(19, 23.5, 23.14)
  check(30.43, 20, 12.41)
  check(3, 44, 4.92)
  check(11, -1.82, 7.127)
  check(2.67, -1.48, 0.18)

  // Look into the west opening. Two raised pairs of ribs flank a wide
  // centre pane, with narrower panes to either side and a foil above.
  for (let i = 0; i < local.length; i += 3) {
    const h = local[i + 1]
    local[i + 1] = -local[i + 2]
    local[i + 2] = h
  }
  const front = indexSurface(local, index)
  const depth = (x, y, z) => assert.ok(Math.abs(front(x, y) - z) < 0.015, `${x},${y}: ${front(x, y)} vs ${z}`)
  depth(11, 8.4, 0.38)
  depth(11, 12.53, 0.52)
  for (const s of [-1, 1]) {
    depth(11 + s * 0.64, 8.4, 0.38)
    depth(11 + s * 0.82, 8.4, 0.57)
    depth(11 + s * 1.1, 8.4, 0.57)
    depth(11 + s * 1.68, 8.4, 0.38)
    depth(11 + s * 2.5, 8.4, 0.86)
  }
})

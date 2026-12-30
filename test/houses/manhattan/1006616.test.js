import test from 'node:test'
import assert from 'node:assert/strict'
import { Batch } from '../../../src/tiles.js'
import { studiesFor } from '../../../src/study.js'
import { TILE, ORIGIN, unlisted } from '../../../src/geo.js'
import { indexSurface } from '../../../src/surfaces.js'
import spec from '../../../surveys/1006616.json' with { type: 'json' }

test('Ukrainian Museum: curved crown with central slot above recessed glass and a vaulted canopy', () => {
  const { tile, feature, bin, ring } = spec
  const select = studiesFor(tile.join(','))
  const shape = ring.slice().reverse().map(([x, z]) => ({
    x: x - (tile[0] - ORIGIN[0]) * 4096, y: z - (tile[1] - ORIGIN[1]) * 4096,
  }))
  shape.push(shape[0])
  const part = { id: feature, extent: 4096 }
  const batch = new Batch()
  select(part, [shape], bin)(batch)
  shape[1].x++
  assert.equal(select(part, [shape], bin), undefined)
  const { position, detail, index } = batch.pack()
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  const stop = unlisted.find(p => p.walk === 'bin-1006616')
  assert.equal(indexSurface(position, index)(stop.x, stop.z, -2), -2)
  const a = ring[0], b = ring[4], angle = Math.atan2(b[1] - a[1], b[0] - a[0])
  const u = Math.cos(angle), v = Math.sin(angle), glass = []
  for (let i = 0; i < position.length; i += 3) {
    const dx = position[i] - a[0] * TILE / 4096, dz = position[i + 2] - a[1] * TILE / 4096
    const p = [dx * u + dz * v, position[i + 1] + 0.68, dz * u - dx * v]
    position.set(p, i)
    if (detail[i + 2] > 9.125) glass.push(p)
  }
  const at = indexSurface(position, index)
  const check = (x, z, h) => assert.ok(Math.abs(at(x, z) - h) < 0.05, `${x},${z}: ${at(x, z)} vs ${h}`)
  check(11.14, 2.74, 4.53)
  check(5.87, 2.74, 3.93)
  check(11.14, 1.97, 14.03)
  check(11.77, 1.97, 15)
  check(9, -15, 12.63)
  check(13, -12, 15.28)
  check(2, -7, 14.18)
  check(11, -20, 4.55)
  assert.ok(glass.length > 0 && glass.every(([, y, z]) => z < 1 && y < 7.7))
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { Batch } from '../../../src/tiles.js'
import { studiesFor } from '../../../src/study.js'
import { TILE, ORIGIN, unlisted } from '../../../src/geo.js'
import { indexSurface } from '../../../src/surfaces.js'
import spec from '../../../surveys/3330521.json' with { type: 'json' }

test('Coignet: the Third Street portico projects over seven widening steps in front of five lights', () => {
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
  const stop = unlisted.find(p => p.walk === 'bin-3330521')
  assert.equal(indexSurface(position, index)(stop.x, stop.z, -2), -2)
  const a = ring[0], b = ring[1], angle = Math.atan2(b[1] - a[1], b[0] - a[0])
  const u = Math.cos(angle), v = Math.sin(angle), glass = []
  for (let i = 0; i < position.length; i += 3) {
    const dx = position[i] - a[0] * TILE / 4096, dz = position[i + 2] - a[1] * TILE / 4096
    const p = [dx * u + dz * v, position[i + 1] + 0.68, dz * u - dx * v]
    position.set(p, i)
    if (detail[i + 2] > 9.125) glass.push(p)
  }
  const at = indexSurface(position, index)
  const check = (x, z, h) => assert.ok(Math.abs(at(x, z) - h) < 0.05, `${x},${z}: ${at(x, z)} vs ${h}`)
  check(4.27, -1, 11.069)
  check(4.27, -11.5, 10.562)
  check(4.27, -12.99, 11.42)
  check(4.27, 0.91, 6.922)
  check(1.72, 0.3, 9.78)
  for (let i = 0; i < 7; i++) check(4.27, 1.07 + i * 0.32, 1.73 - 0.18 * i)
  check(4.27, 3.41, 0.65)
  assert.equal(at(4.27, 3.7, -2), -2)
  assert.ok(glass.every(([, , z]) => Math.abs(z + 0.19) < 0.001))
  const lights = new Set(glass.map(([x, y]) => `${Math.round(x / 2.55 - 0.67)},${y > 6}`))
  assert.equal(lights.size, 5)
  assert.ok(!lights.has('1,false'))
})

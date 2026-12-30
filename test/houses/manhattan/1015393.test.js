import { test } from 'node:test'
import assert from 'node:assert/strict'
import { TILE, ORIGIN } from '../../../src/geo.js'
import { Batch } from '../../../src/tiles.js'
import { studiesFor } from '../../../src/study.js'
import { indexSurface } from '../../../src/surfaces.js'
import spec from '../../../surveys/1015393.json' with { type: 'json' }

test('110–112 Fifth: two fanlights and three on 16th, with three raised roof clusters', () => {
  const { ring, tile, bin } = spec
  const points = ring.slice().reverse().map(([x, z]) => ({
    x: x - 4096 * (tile[0] - ORIGIN[0]), y: z - 4096 * (tile[1] - ORIGIN[1]),
  }))
  points.push(points[0])
  const draw = studiesFor(tile.join(','))({ id: 58896440, extent: 4096 }, [points], bin)
  const batch = new Batch()
  draw(batch)
  const { position, detail, index } = batch.pack()
  assert.ok(index.length / 3 < 12000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  const scale = TILE / 4096
  function inWall(a, b) {
    const local = position.slice()
    const angle = Math.atan2(b[1] - a[1], b[0] - a[0])
    const u = Math.cos(angle), v = Math.sin(angle)
    for (let i = 0; i < local.length; i += 3) {
      const x = position[i] - a[0] * scale, z = position[i + 2] - a[1] * scale
      local.set([x * u + z * v, position[i + 1] + 0.68, z * u - x * v], i)
    }
    return local
  }
  const front = inWall(ring[0], ring[1]), side = inWall(ring.at(-1), ring[0])
  const roof = indexSurface(front, index)
  for (const [x, d, h] of [[8, 10, 45.9], [20, 12, 51.13], [18, 38, 50.43], [7, 45, 50.82]]) {
    assert.ok(Math.abs(roof(x, -d) - h) < 0.002)
  }
  function crown(local, x, y) {
    for (let i = 0; i < local.length; i += 3) {
      if (detail[i + 2] > 9.125 && Math.hypot(local[i] - x, local[i + 1] - y, local[i + 2] - 0.057) < 0.002) return true
    }
    return false
  }
  for (const x of [7.6, 19.9]) assert.ok(crown(front, x, 14.41))
  for (const x of [7, 16.75, 26.45]) assert.ok(crown(side, x, 14.2))
})

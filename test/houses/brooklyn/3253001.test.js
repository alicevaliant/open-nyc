import { test } from 'node:test'
import assert from 'node:assert/strict'
import { TILE } from '../../../src/geo.js'
import { Batch } from '../../../src/tiles.js'
import { drawStudy } from '../../../src/study.js'
import { indexSurface } from '../../../src/surfaces.js'
import spec from '../../../surveys/3253001.json' with { type: 'json' }

test('New Lots Community Church: packed heights above the forecourt', () => {
  const mesh = new Batch()
  drawStudy(mesh, spec)
  const { position, index, detail } = mesh.pack()
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length > 0 && index.length <= 36000)
  const [x, z] = spec.ring[0]
  const dx = spec.ring[1][0] - x, dz = spec.ring[1][1] - z
  const span = Math.hypot(dx, dz)
  for (let i = 0; i < position.length; i += 3) {
    const a = position[i] - x * TILE / 4096, b = position[i + 2] - z * TILE / 4096
    position.set([(a * dx + b * dz) / span, position[i + 1] + 0.73, (a * dz - b * dx) / span], i)
  }
  const at = indexSurface(position, index)
  function probe(x, depth, height) {
    assert.ok(Math.abs(at(x, depth) - height) < 0.035, `${x},${depth}: ${at(x, depth)} vs ${height}`)
  }
  probe(6.51, 12, 12.25) // nave ridge
  probe(2, 12, 9.63)
  probe(11, 12, 9.72)
  probe(4.35, 2, 13.69) // square stage ledge
  probe(6.55, 1.9, 22.78)
  probe(6.55, -0.92, 0.15)
})

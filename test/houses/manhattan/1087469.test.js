import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Batch } from '../../../src/tiles.js'
import { drawStudy } from '../../../src/study.js'
import { TILE } from '../../../src/geo.js'
import { indexSurface } from '../../../src/surfaces.js'
import spec from '../../../surveys/1087469.json' with { type: 'json' }

test('3940 Broadway: low roof, taller entrance crest and divided arch heads around the corner', () => {
  const batch = new Batch()
  drawStudy(batch, spec)
  const { position, index, detail } = batch.pack()
  assert.ok(index.length / 3 <= 12000 && position.every(Number.isFinite) && detail.every(Number.isFinite))
  const at = indexSurface(position, index)
  assert.ok(Math.abs(at(5338, -13960) - 11.42) < 0.003)
  function vertex(edge, distance, height, offset, glass) {
    const [a, b] = spec.ring.slice(edge, edge + 2)
    const u = b[0] - a[0], v = b[1] - a[1], n = Math.hypot(u, v)
    const x = a[0] * TILE / 4096 + (u * distance - v * offset) / n
    const z = a[1] * TILE / 4096 + (u * offset + v * distance) / n
    for (let i = 0; i < position.length; i += 3) {
      if (Math.hypot(position[i] - x, position[i + 1] + 0.68 - height, position[i + 2] - z) < 0.003 &&
          (!glass || detail[i + 2] > 9.125)) return true
    }
    return false
  }
  assert.ok(vertex(2, 5.2, 15.95, 0.61, false))
  assert.ok(vertex(2, 10.2, 9.92, 0.032, true))
  assert.ok(vertex(5, Math.hypot(37, 25) * TILE / 16384, 9.92, 0.032, true))
})

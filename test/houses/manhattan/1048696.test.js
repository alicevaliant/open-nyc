import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Batch } from '../../../src/tiles.js'
import { drawStudy } from '../../../src/study.js'
import { TILE } from '../../../src/geo.js'
import { indexSurface } from '../../../src/surfaces.js'
import spec from '../../../surveys/1048696.json' with { type: 'json' }

test('215 East 83rd: pitched nave, two unequal spires and five pointed upper lights', () => {
  const batch = new Batch()
  drawStudy(batch, spec)
  const { position, index, detail } = batch.pack()
  assert.ok(index.length / 3 <= 12000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  const [a, b] = spec.ring[0], [c, d] = spec.ring[5]
  const span = Math.hypot(c - a, d - b), u = (c - a) / span, v = (d - b) / span
  const local = position.slice(), glass = []
  for (let i = 0; i < local.length; i += 3) {
    const x = position[i] - a * TILE / 4096, z = position[i + 2] - b * TILE / 4096
    local.set([u*x + v*z, position[i+1] + 0.68, u*z - v*x], i)
    if (detail[i+2] > 9.125) glass.push(local.slice(i, i+3))
  }
  const at = indexSurface(local, index)
  function close(h, target) {
    assert.ok(Math.abs(h - target) < 0.01, `${h} vs ${target}`)
  }
  close(at(3, -18), 12.295 + .813 * (3 + .037 * 18))
  close(at(9, -18), 24.647 - .821 * (9 + .037 * 18))
  close(at(4, -4), 17.54)
  close(at(1.26, -1.48), 23.55)
  close(at(12.46, -3.25), 36.96)
  function head(x, y, z) {
    assert.ok(glass.some(([a, b, c]) => Math.hypot(x-a, y-b, z-c) < .002), `${x} ${y} ${z}`)
  }
  for (const x of [3.24, 4.58, 5.99, 7.5, 8.82]) head(x, x === 4.58 || x === 7.5 ? 10.77 : 10.55, -.14)
  head(7.48, 6.46, -.117)
  head(6.14, 16.27, -.46)
  head(12.33, 17.56, .09)
})

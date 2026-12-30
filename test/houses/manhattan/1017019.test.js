import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Batch } from '../../../src/tiles.js'
import { TILE } from '../../../src/geo.js'
import { drawStudy } from '../../../src/study.js'
import { indexSurface } from '../../../src/surfaces.js'
import spec from '../../../surveys/1017019.json' with { type: 'json' }

test('2 Park Avenue: seven rows only on the 24-stack middle tier, below the independent upper roof', () => {
  const batch = new Batch()
  drawStudy(batch, spec)
  const { position, index, detail } = batch.pack()
  assert.ok(index.length <= 36000 && position.every(Number.isFinite) && detail.every(Number.isFinite))
  const [[a, b], [c, d]] = spec.ring
  const span = Math.hypot(c - a, d - b), u = (c - a) / span, v = (d - b) / span
  const local = position.slice(), lights = []
  for (let i = 0; i < position.length; i += 3) {
    const x = position[i] - a * TILE / 4096, z = position[i + 2] - b * TILE / 4096
    const p = [u * x + v * z, position[i + 1] + 0.68, u * z - v * x]
    local.set(p, i)
    if (detail[i + 2] > 9.125) lights.push(p)
  }
  const at = indexSurface(local, index)
  const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 0.03, `${actual} vs ${expected}`)
  close(at(4, -0.84), 91.34)
  close(at(24.2, -1.68), 95.64)
  close(at(24.2, -3.1), 94.94)
  close(at(0.72, -24), 91.34)
  assert.equal(at(3, 0.95, -2), -2)
  assert.equal(lights.length, 24 * 7 * 4)
  assert.ok(lights.every(([, y, z]) => y > 65.68 && y < 89.3 && z > 0.2))
  for (let i = 0; i < 7; i++) {
    const row = lights.filter(([, y]) => Math.abs(y - (89.14 - 3.66 * i)) < 0.01)
    assert.equal(row.length, 48)
    const left = Math.min(...row.map(([x]) => x))
    close(left, 3.2 - 0.585 + 0.055)
    assert.equal(row.filter(([x]) => Math.abs(x - 24.2) < 3).length, 8)
  }
})

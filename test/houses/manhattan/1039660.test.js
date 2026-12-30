import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Batch } from '../../../src/tiles.js'
import { TILE } from '../../../src/geo.js'
import { indexSurface } from '../../../src/surfaces.js'
import { draw } from '../../../src/houses/manhattan/1039660.js'
import spec from '../../../surveys/1039660.json' with { type: 'json' }

test('351 East 51st Street: four triplets, a low rear court and two-axis setbacks', () => {
  const mesh = new Batch()
  draw(mesh, spec)
  const { position, index, detail } = mesh.pack()
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length / 3 <= 12000)
  const [[ax, az], [bx, bz]] = spec.ring
  const span = Math.hypot(bx - ax, bz - az)
  const u = (bx - ax) / span, v = (bz - az) / span
  const panes = []
  for (let i = 0; i < position.length; i += 3) {
    const dx = position[i] - ax * TILE / 4096, dz = position[i + 2] - az * TILE / 4096
    const x = dx * u + dz * v, y = position[i + 1] + 0.68, z = dz * u - dx * v
    position.set([x, y, z], i)
    if (detail[i + 2] > 9.125) panes.push([x, y, z])
  }
  const at = indexSurface(position, index)
  const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 0.02, `${actual} vs ${expected}`)
  close(at(2.5, -2.5), 18.91)
  close(at(6.2, -6), 44.02)
  close(at(12.1, -12.1), 60.45)
  close(at(16.6, -12.1), 70.43)
  close(at(24, -17.5), 82.4)
  close(at(32, -26), 5.43)
  assert.equal(at(3.2, 0.7, -2), -2)
  const heads = panes.filter(([, y, z]) => y > 17.22 && y < 17.85 && Math.abs(z - 0.031) < 0.001)
  for (const x of [2.1, 4.48, 6.94, 10.26, 12.56, 14.92, 21.73, 23.95, 26.26, 31.05, 33.38, 35.71]) {
    assert.ok(heads.some(([cx]) => Math.abs(cx - x) < 0.001))
  }
})

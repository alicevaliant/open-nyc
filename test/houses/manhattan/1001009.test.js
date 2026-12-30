import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Batch } from '../../../src/tiles.js'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/manhattan/1001009.js'
import { indexSurface } from '../../../src/surfaces.js'
import spec from '../../../surveys/1001009.json' with { type: 'json' }

test('56 Pine: raised ends, taller central core, stacked sashes and projecting arch rims', () => {
  const mesh = new Batch()
  draw(mesh, spec)
  const { position, detail, index } = mesh.pack()
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length > 0 && index.length <= 36000)
  const [[a, b], [u, v]] = spec.ring, span = Math.hypot(u - a, v - b)
  const glass = []
  for (let i = 0; i < position.length; i += 3) {
    const dx = position[i] - a * TILE / 4096, dz = position[i + 2] - b * TILE / 4096
    const x = ((u - a) * dx + (v - b) * dz) / span
    const z = ((u - a) * dz - (v - b) * dx) / span
    const y = position[i + 1] + 0.68
    position.set([x, y, z], i)
    if (detail[i + 2] > 9.125) glass.push([x, y, z])
  }
  const at = indexSurface(position, index)
  const near = (x, z, y) => assert.ok(Math.abs(at(x, z, -2) - y) < 0.03, `${x},${z}: expected ${y}, got ${at(x, z, -2)}`)
  near(4, -2, 57.685)
  near(4, -6, 60.615)
  near(10, -19, 60.285)
  near(3, -20, 73.305)
  near(6, -24, 67.425)
  near(4, -26, 69.915)
  near(6, -32, 60.54)
  near(2, -34, 64.275)
  near(7, 0.46, 57.48)
  near(7, 0.62, -2)
  for (const sill of [18.43, 22.19, 27.04, 31.17, 35.57, 39.68, 43.65]) {
    const lights = glass.filter(([, y, z]) => Math.abs(y - sill - 0.09) < 0.01 && z < 0)
    assert.equal(lights.length, 12)
  }
  // Four deep arches above the door pairs, not another row of tall sashes.
  const crowns = []
  for (let i = 0; i < position.length; i += 3) {
    if (Math.abs(position[i + 1] - 5.22) < 0.001 && Math.abs(position[i + 2] - 0.19) < 0.001)
      crowns.push(position[i])
  }
  for (const x of [1.743, 5.228, 8.714, 12.2]) assert.ok(crowns.some(u => Math.abs(u - x) < 0.003))
  const doors = glass.filter(([, y]) => Math.abs(y - 0.23) < 0.01)
  assert.equal(doors.length, 16)
})

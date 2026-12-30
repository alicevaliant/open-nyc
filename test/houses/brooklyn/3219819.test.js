import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Batch } from '../../../src/tiles.js'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/brooklyn/3219819.js'
import { indexSurface } from '../../../src/surfaces.js'
import spec from '../../../surveys/3219819.json' with { type: 'json' }

test('Baxter House: unequal roofs and shed on East 48th Street', () => {
  const mesh = new Batch()
  draw(mesh, spec)
  const { position, index, detail } = mesh.pack()
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length > 0 && index.length / 3 <= 12000)
  const [[a, b], [c, d]] = spec.ring
  const len = Math.hypot(c - a, d - b), u = (c - a) / len, v = (d - b) / len
  const glass = []
  for (let i = 0; i < position.length; i += 3) {
    const dx = position[i] - a * TILE / 4096, dz = position[i + 2] - b * TILE / 4096
    const x = dx * u + dz * v, z = dz * u - dx * v, h = position[i + 1] + 0.68
    position.set([x, h, z], i)
    if (detail[i + 2] > 9.125) glass.push([x, h, z])
  }
  const at = indexSurface(position, index)
  const close = (a, b) => assert.ok(Math.abs(a - b) < 0.05, `${a} vs ${b}`)
  close(at(4, -1), 5.33)
  close(at(4, -4), 7.16)
  close(at(4, -7.1), 9.52)
  close(at(4, -9), 8.07)
  close(at(4, -12.5), 5.6)
  close(at(-3, -7.4), 6.93)
  close(at(-8, -6), 3.44)
  assert.equal(at(4, 6, -2), -2)
  close(at(0.78, -7), 11.02)
  close(at(9.35, -7), 11.07)
  // The surface sampler sees the roof here, not the landing underneath it.
  close(at(2.24, -0.75), 5.21)
  assert.ok(position.some((x, i) => i % 3 === 0 && Math.abs(x - 3.58) < 0.01 &&
    Math.abs(position[i + 1] - 0.79) < 0.01 && Math.abs(position[i + 2] + 0.45) < 0.01))
  close(at(2.24, 0.55), 0.146)
  const front = glass.filter(([, , z]) => Math.abs(z+1.536) < 0.01)
  assert.equal(front.filter(([, h]) => h > 3.9).length, 8)
  assert.equal(front.filter(([, h]) => h < 3.3).length, 8)
  assert.equal(glass.filter(([, , z]) => Math.abs(z+2.496) < 0.01).length, 8)
  assert.equal(glass.filter(([, h]) => h > 4.6).length, 8)
})

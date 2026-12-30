import test from 'node:test'
import assert from 'node:assert/strict'
import { Batch } from '../../../src/tiles.js'
import { TILE } from '../../../src/geo.js'
import { drawStudy } from '../../../src/study.js'
import { indexSurface } from '../../../src/surfaces.js'
import spec from '../../../surveys/3115676.json' with { type: 'json' }

const mesh = new Batch()
drawStudy(mesh, spec)
const { position, index, detail } = mesh.pack()
const [a, b] = spec.ring
const dx = b[0] - a[0], dz = b[1] - a[1], span = Math.hypot(dx, dz)
const local = position.slice()
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a[0] * TILE / 4096, z = position[i+2] - a[1] * TILE / 4096
  local.set([(x * dx + z * dz) / span, position[i+1] + 0.68, (x * dz - z * dx) / span], i)
}
const roof = indexSurface(local, index)
const close = (x, d, h) => assert.ok(Math.abs(roof(x, d) - h) < 0.05, `${x},${d}: ${roof(x,d)} vs ${h}`)

test('Evangel: parapet, asymmetric wings, pitched nave and five treads', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 36000)
  close(-2, 2, 14.68)
  close(-2, -0.55, 15.42)
  close(-6.6, 9, 4.15)
  close(-2, 10, 5.67)
  close(7.9, 10, 12.33)
  close(10.9, 10, 9.03)
  close(16.2, 2.25, 5.17)
  for (let i = 0; i < 5; i++) close(7.8, -1.95 - i * 0.3, 0.69 - i * 0.14)
  assert.equal(roof(7.8, -3.6, -2), -2)
})

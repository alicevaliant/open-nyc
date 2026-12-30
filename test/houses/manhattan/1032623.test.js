import test from 'node:test'
import assert from 'node:assert/strict'
import { Batch } from '../../../src/tiles.js'
import { TILE } from '../../../src/geo.js'
import { drawStudy } from '../../../src/study.js'
import { indexSurface } from '../../../src/surfaces.js'
import spec from '../../../surveys/1032623.json' with { type: 'json' }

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

test('First Baptist: asymmetric belfries, outboard turrets and pitched brick-red roofs', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 36000)
  close(1.38, 1.68, 36.33)
  close(9.72, 1.83, 25.37)
  close(5.5, 0.55, 21.48)
  close(-6.36, 4.87, 18.41)
  close(15.49, 6.37, 18.08)
  close(5.34, 12, 21.09)
  close(10.34, 12, 16.25)
  close(-11, 16, 10.69)
  close(21.2, 12, 10.81)
  close(5.48, -0.38, 0.14)
  assert.equal(roof(5.48, -1, -2), -2)
})

test('First Baptist: rosette behind the stepped archivolts, cornice projects farther', () => {
  // Rotate the height probe onto the front wall, with the street side positive.
  const upright = local.slice()
  for (let i = 0; i < local.length; i += 3) {
    upright[i + 1] = -local[i + 2]
    upright[i + 2] = local[i + 1]
  }
  const front = indexSurface(upright, index)
  assert.ok(Math.abs(front(5.59, 8.57) + 0.53) < 0.01)
  assert.ok(Math.abs(front(5.59, 10.48) + 0.51) < 0.01)
  assert.ok(Math.abs(front(7.09, 2.15) + 0.45) < 0.01)
  assert.ok(Math.abs(front(5.59, 13) - 0.19) < 0.01)
  assert.ok(Math.abs(front(5.59, 16.91) - 0.31) < 0.01)
})

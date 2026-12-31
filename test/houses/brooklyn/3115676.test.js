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

// Project the actual mesh along the street normal, retaining the foremost face.
const elevation = local.slice()
for (let i = 0; i < local.length; i += 3) {
  elevation[i + 1] = -local[i + 2]
  elevation[i + 2] = local[i + 1]
}
const front = indexSurface(elevation, index)
function projection(x, y, expected) {
  const z = front(x, y)
  assert.ok(Math.abs(z - expected) < 0.015, `${x},${y}: ${z} vs ${expected}`)
}

test('Evangel: two orders of stone return around the inset door and transom', () => {
  projection(7.84, 1.6, 0.37)
  projection(7.81, 3.45, 0.32)
  for (const [offset, z] of [[0.11, 0.65], [0.25, 0.93]]) {
    projection(7.81, 3.5 + offset, z)
    projection(6.51 - offset, 1.6, z)
    projection(9.11 + offset, 1.6, z)
  }
  projection(7.81, 4.14, 1.12)
})

test('Evangel: the timber screen has four lower rails and one above the pointed head', () => {
  for (const y of [1.29, 1.69, 2.09, 2.49, 3.24]) projection(16.32, y, -0.84)
  projection(16.32, 2.95, -0.74)
  for (const y of [1.49, 1.89, 2.29, 2.69, 3.12, 3.41])
    assert.equal(front(16.32, y), -Infinity)
})

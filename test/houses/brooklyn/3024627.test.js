import test from 'node:test'
import assert from 'node:assert/strict'
import { TILE } from '../../../src/geo.js'
import { indexSurface } from '../../../src/surfaces.js'
import { Batch } from '../../../src/tiles.js'
import { draw } from '../../../src/houses/brooklyn/3024627.js'
import spec from '../../../surveys/3024627.json' with { type: 'json' }

test('47 Plaza Street West: narrow nose, inset sashes, shoulders and peak', () => {
  const batch = new Batch()
  draw(batch, spec)
  const { position, index, detail } = batch.pack()
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 36000 && index.every(i => i < position.length / 3))
  const [a, b] = spec.ring
  const dx = b[0] - a[0], dz = b[1] - a[1], length = Math.hypot(dx, dz)
  const local = position.slice()
  for (let i = 0; i < local.length; i += 3) {
    const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
    local.set([(x * dx + z * dz) / length, position[i + 1] + 0.68, (x * dz - z * dx) / length], i)
  }
  const top = indexSurface(local, index)
  const near = (y, expected) => assert.ok(Math.abs(y - expected) < 0.025, `${y} vs ${expected}`)
  near(top(1.01, 0.09), 47.04)
  near(top(0.7, 1.7), 45.44)
  near(top(-5.4, 24), 49.01)
  near(top(-10.9, 28), 59.76)
  assert.equal(top(2.9, 5, -2), -2)
  for (let i = 0; i < local.length; i += 3) {
    const y = local[i + 1]
    local[i + 1] = -local[i + 2]
    local[i + 2] = y
  }
  const front = indexSurface(local, index)
  near(front(0.97, 5.7), -0.14)
  near(front(0.12, 5.7), 0.14)
  near(front(1.13, 42.54), 0.64)
})

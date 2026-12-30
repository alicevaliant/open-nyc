import test from 'node:test'
import assert from 'node:assert/strict'
import { TILE } from '../../../src/geo.js'
import { indexSurface } from '../../../src/surfaces.js'
import { Batch } from '../../../src/tiles.js'
import { draw } from '../../../src/houses/manhattan/1051394.js'
import spec from '../../../surveys/1051394.json' with { type: 'json' }

test('31 Central Park North: layered roof, light court and recessed portal', () => {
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
  near(top(6.2, 4.2), 29.82)
  near(top(0.26, 4.2), 35.71)
  near(top(11, 14), 37.67)
  near(top(6, 19), 40.1)
  near(top(19, 25), 29.09)
  near(top(13, 29), 32.71)
  assert.equal(top(23, 13, -2), -2)
  // Reproject to read outward relief across the doorway.
  for (let i = 0; i < local.length; i += 3) {
    const y = local[i + 1]
    local[i + 1] = -local[i + 2]
    local[i + 2] = y
  }
  const front = indexSurface(local, index)
  near(front(15.1, 3.45), -0.36)
  near(front(15.1, 5.8), 1.12)
  near(front(17.36, 10.3), -0.17)
})

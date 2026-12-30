import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Batch } from '../../../src/tiles.js'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/manhattan/1055257.js'
import { indexSurface } from '../../../src/surfaces.js'
import spec from '../../../surveys/1055257.json' with { type: 'json' }

test('The Lucetine retains both deep courts and the seven full rows over the entrance', () => {
  const mesh = new Batch()
  draw(mesh, spec)
  const { position, detail, index } = mesh.pack()
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length > 0 && index.length <= 36000)
  const [[a, b], [u, v]] = spec.ring
  const span = Math.hypot(u - a, v - b)
  const glass = []
  for (let i = 0; i < position.length; i += 3) {
    const dx = position[i] - a * TILE / 4096, dz = position[i + 2] - b * TILE / 4096
    const x = ((u - a) * dx + (v - b) * dz) / span
    const z = ((u - a) * dz - (v - b) * dx) / span
    const y = position[i + 1] + 0.68
    position.set([x, y, z], i)
    if (detail[i + 2] > 9.125 && z > -0.5) glass.push([x, y, z])
  }
  const at = indexSurface(position, index)
  const near = (x, z, y) => assert.ok(Math.abs(at(x, z, -2) - y) < 0.03, `${x},${z}: expected ${y}, got ${at(x, z, -2)}`)
  near(8, -4, 27.32)
  near(10, -13, 27.16)
  near(10, -19, 30.61)
  near(10, -24, 27.3)
  near(17, -18, 27.3)
  near(3, -18, -2)
  near(17, -12, -2)
  near(10, 1.6, 0.16)
  near(10, 1.95, -2)
  near(10, 0.4, 28.62)
  assert.equal(glass.length, (8 * 7 + 7) * 4)
  for (const sill of [4.76, 7.91, 11.09, 14.33, 17.56, 20.81, 24.14]) {
    const bottoms = glass.filter(([, y, z]) => Math.abs(y - sill - 0.09) < 0.01 && z < -0.22)
    assert.equal(bottoms.length, 16)
  }
})

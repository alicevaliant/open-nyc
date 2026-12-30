import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Batch } from '../../../src/tiles.js'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/brooklyn/3000350.js'
import { indexSurface } from '../../../src/surfaces.js'
import spec from '../../../surveys/3000350.json' with { type: 'json' }

test('81 Willoughby: hip, raised terraces, low court and curved entrance', () => {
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
  near(6, -18, 37.29)
  near(2, -18, 36.22)
  near(6, -4, 35.88)
  near(19, -4, 37.78)
  near(21, -14, 37.05)
  near(24, -19, 40.5)
  near(23, -25, 9.21)
  near(10, 0.9, 34.07)
  near(-4, 0, 4.68)
  near(-4.4, 0.4, -2)
  const panes = glass.filter(([x, y, z]) => x > 0 && z > 0 && Math.abs(y - 6.4) < 0.01)
  assert.equal(panes.length, 18)
})

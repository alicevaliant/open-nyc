import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Batch } from '../../../src/tiles.js'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/brooklyn/3000324.js'
import { indexSurface } from '../../../src/surfaces.js'
import spec from '../../../surveys/3000324.json' with { type: 'json' }

function localMesh() {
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
  return { position, index, glass }
}

test('Jay Street: distinct high tower, lower hip, lantern caps and five-light loggia', () => {
  const { position, index, glass } = localMesh()
  const at = indexSurface(position, index)
  const near = (x, z, y) => assert.ok(Math.abs(at(x, z, -2) - y) < 0.03, `${x},${z}: expected ${y}, got ${at(x, z, -2)}`)
  near(1.65, -3.8, 39)
  near(8.86, -4.3, 31.28)
  near(1.5, -10, 27.73)
  near(5, -14, 26.68)
  near(1, -18, 26.69)
  near(9, -26, 23.43)
  near(13, -19, -2)
  near(0.64, -0.14, 33.87)
  near(4.86, -0.14, 33.87)
  near(13.36, -0.14, 25.6)
  near(3.8, 0.8, 21.98)
  near(9.1, 1, -2)
  const lights = glass.filter(([x, y]) => x > 6 && Math.abs(y - 18.716) < 0.01)
  assert.equal(lights.length, 10)
})

test('Jay Street: three clustered piers and stepped portal recess', () => {
  const { position, index } = localMesh()
  // Probe depth along the street normal instead of height above grade.
  for (let i = 0; i < position.length; i += 3) {
    const y = position[i + 1]
    position[i + 1] = position[i + 2]
    position[i + 2] = y
  }
  const depth = indexSurface(position, index)
  for (const x of [6.07, 9.075, 12.155]) {
    assert.ok(depth(x, 17.12) > 0.4) // capital
    for (const side of [-1, 1]) {
      const flank = depth(x + side * 0.25, 11.3)
      assert.ok(flank > 0.11 && flank < depth(x, 11.3) - 0.04)
    }
  }
  for (const side of [-1, 1]) {
    const x = 9.09 + side * 1.83
    assert.ok(Math.abs(depth(x, 1.05) + 0.35) < 0.02) // stone foot
    assert.ok(depth(x, 1.5) < -0.7)
    assert.ok(Math.abs(depth(9.09 + side * 3.35, 4.5)) < 0.02) // spandrel
  }
})

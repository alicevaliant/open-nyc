import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Batch } from '../../../src/tiles.js'
import { TILE } from '../../../src/geo.js'
import { indexSurface } from '../../../src/surfaces.js'
import { draw } from '../../../src/houses/manhattan/1001967.js'
import spec from '../../../surveys/1001967.json' with { type: 'json' }

function localMesh() {
  const mesh = new Batch()
  draw(mesh, spec)
  const { position, index, detail } = mesh.pack()
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length / 3 <= 12000)
  const [[ax, az], [bx, bz]] = spec.ring
  const span = Math.hypot(bx - ax, bz - az)
  const u = (bx - ax) / span, v = (bz - az) / span
  const panes = []
  for (let i = 0; i < position.length; i += 3) {
    const dx = position[i] - ax * TILE / 4096, dz = position[i + 2] - az * TILE / 4096
    const x = dx * u + dz * v, y = position[i + 1] + 0.68, z = dz * u - dx * v
    position.set([x, y, z], i)
    if (detail[i + 2] > 9.125) panes.push([x, y, z])
  }
  return { position, index, panes }
}

test('185 West Broadway: screened entrance and low court below stepped wings', () => {
  const { position, index, panes } = localMesh()
  const at = indexSurface(position, index)
  const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 0.02, `${actual} vs ${expected}`)
  close(at(3, -22), 21.12)
  close(at(12, -3), 26.26)
  close(at(24, -33), 6.59)
  close(at(44, -48), 33.02)
  close(at(24, -42), 36.63)
  close(at(4.2, 1.2), 3.44)
  assert.equal(at(4.2, 1.8, -2), -2)
  const screen = panes.filter(([x, , z]) => x > 3.2 && x < 14.5 && Math.abs(z) < 0.001)
  assert.equal(screen.length, 7 * 23 * 4)
  assert.ok(screen.some(([x, y]) => Math.abs(x - 8.03) < 0.001 && Math.abs(y - 16.22) < 0.001))
})

test('185 West Broadway: inset door lights and top-weighted transoms at the left return', () => {
  const { position, index } = localMesh()
  // Look straight into the elevation: indexSurface now returns frontmost projection.
  for (let i = 0; i < position.length; i += 3) {
    const y = position[i + 1]
    position[i + 1] = position[i + 2]
    position[i + 2] = y
  }
  const face = indexSurface(position, index)
  for (const start of [4.04, 5.06, 6.95, 7.97]) {
    const glass = face(start + 0.51, 1.5)
    assert.ok(glass > -0.6 && face(start + 0.05, 1.5) > glass + 0.08)
    assert.ok(face(start + 0.51, 0.76) > glass + 0.08)
  }
  for (const [lower, upper] of [[7.22, 8.24], [11.8, 12.84], [16.4, 17.5]]) {
    const glass = face(1.6, lower - 1)
    assert.ok(glass < -0.25 && glass > -0.35)
    assert.ok(face(1.6, lower) > glass + 0.1 && face(1.6, upper) > glass + 0.1)
    assert.ok(face(0.7, lower) > face(0.7, lower - 1) + 0.15)
  }
})

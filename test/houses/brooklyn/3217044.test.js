import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Batch } from '../../../src/tiles.js'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/brooklyn/3217044.js'
import { indexSurface } from '../../../src/surfaces.js'
import spec from '../../../surveys/3217044.json' with { type: 'json' }

test('Flatlands: diamond lattice under the hip, high fan and spire at opposite ends', () => {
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
    const x = dx * u + dz * v, z = dz * u - dx * v, h = position[i + 1] + 2
    position.set([x, h, z], i)
    if (detail[i + 2] > 9.125) glass.push([x, h, z])
  }
  const at = indexSurface(position, index)
  const close = (a, b) => assert.ok(Math.abs(a - b) < 0.05, `${a} vs ${b}`)
  close(at(3.92, -12), 11.13)
  close(at(0, -12), 9.56)
  close(at(9, -12), 9.03)
  close(at(3.56, -4.16), 7.36)
  close(at(3.4, -0.5), 11.46)
  close(at(4.02, -22.72), 26.94)
  close(at(5.92, -22.72), 15.36)
  assert.equal(at(5, 7, -2), -2)
  // The lean-to is nearer than the stair on the projecting wing.
  close(at(7.8, -1.4), 2.317)
  close(at(7.8, -4.41), 0.81)
  const fan = glass.filter(([, h]) => h > 8)
  assert.ok(fan.length && fan.every(([x, h, z]) => h <= 9.52 && x > 3 && x < 4.4 && z > -5.5))
  const lattice = glass.filter(([, , z]) => z > 0)
  assert.equal(lattice.length, 4)
  close(Math.max(...lattice.map(([, h]) => h)), 4.48)
})

test('Flatlands: the lean-to light faces the service yard and the diamond sits behind its casing', () => {
  const mesh = new Batch()
  draw(mesh, spec)
  const { position, index, detail } = mesh.pack()
  const [[a, b], [c, d]] = spec.ring
  const len = Math.hypot(c - a, d - b), u = (c - a) / len, v = (d - b) / len
  const small = []
  for (let i = 0; i < position.length; i += 3) {
    const dx = position[i] - a * TILE / 4096, dz = position[i + 2] - b * TILE / 4096
    const x = dx * u + dz * v, z = dz * u - dx * v, h = position[i + 1] + 2
    // Swap height and projection to sample toward the facade.
    position.set([x, z, h], i)
    if (detail[i + 2] > 9.125 && h < 2 && z > -2) {
      const [p, q, w] = spec.sources[0].projection.map(([r, s, t, k]) => r*x + s*h + t*z + k)
      small.push([p / w, q / w])
    }
  }
  // Near end, not the side wall: glass left of the pipe in the 960 px source.
  for (const x of [409, 428]) for (const y of [677, 710]) {
    assert.ok(small.some(([p, q]) => Math.hypot(p - x, q - y) < 7), `lean-to corner ${x},${y}`)
  }
  const depth = indexSurface(position, index)
  const pane = depth(5.26, 3.84), casing = depth(5.84, 3.84), edge = depth(5.97, 3.84)
  assert.ok(pane > 0.02 && casing > pane + 0.06 && edge > casing + 0.02)
})

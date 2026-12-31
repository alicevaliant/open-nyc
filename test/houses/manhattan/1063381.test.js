import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Batch } from '../../../src/tiles.js'
import { drawStudy } from '../../../src/study.js'
import { wallStyle } from '../../../src/facades.js'
import { TILE } from '../../../src/geo.js'
import { indexSurface } from '../../../src/surfaces.js'
import spec from '../../../surveys/1063381.json' with { type: 'json' }

test('216 Fort Washington Avenue: the high hipped hall sits behind the stone arch and recessed doors', () => {
  const mesh = new Batch()
  drawStudy(mesh, spec)
  const { position, index, detail } = mesh.pack()
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 36000)
  const [x, z] = spec.ring[0], [X, Z] = spec.ring[9]
  const span = Math.hypot(X - x, Z - z), u = (X - x) / span, v = (Z - z) / span
  const glass = []
  for (let i = 0; i < position.length; i += 3) {
    const dx = position[i] - x * TILE / 4096, dz = position[i + 2] - z * TILE / 4096
    const p = [dx * u + dz * v, position[i + 1] + 0.68, dz * u - dx * v]
    position.set(p, i)
    const kind = detail[i + 2]
    if (kind >= 1 && kind < 2) assert.equal(wallStyle(kind).style, 'blank')
    if (kind > 9.125) glass.push(p)
  }
  const at = indexSurface(position, index)
  const close = (x, z, y) => assert.ok(Math.abs(at(x, z) - y) < 0.05, `${at(x, z)} vs ${y}`)
  const hall = (q, t, h) => {
    const norm = Math.hypot(1, 0.2189)
    close((q + 0.2189 * t) / norm, (q * 0.2189 - t) / norm, h)
  }
  hall(27.89, 66, 30.31)
  hall(27.89, 28, 25.21)
  hall(27.89, 125, 25.57)
  hall(9, 70, 22.27)
  hall(27.89, 138, 18.02)
  close(28.1, -2.8, 16.9)
  close(28.9, 2.45, 0.66)
  close(28.9, 3.31, 0.165)
  assert.equal(at(28.9, 3.7, -2), -2)
  assert.ok(glass.some(([x, y, z]) => x > 26 && x < 30 && y < 3.5 && z < -0.95))
  assert.ok(glass.some(([x, y]) => x > 18 && x < 21 && y > 14))
})

// Turn the wall toward +Y so the surface probe sees the foremost face, not
// hidden panes behind an uncut wall. x follows the selected ring segment.
function elevation(edge) {
  const mesh = new Batch()
  drawStudy(mesh, spec)
  const { position, index } = mesh.pack()
  const [x, z] = spec.ring[edge], [X, Z] = spec.ring[edge + 1]
  const span = Math.hypot(X - x, Z - z), u = (X - x) / span, v = (Z - z) / span
  for (let i = 0; i < position.length; i += 3) {
    const dx = position[i] - x * TILE / 4096, dz = position[i + 2] - z * TILE / 4096
    position.set([dx * u + dz * v, dz * u - dx * v, position[i + 1] + 0.68], i)
  }
  return indexSurface(position, index)
}

test('the left tower has three deep window stacks with brick between lights and two high rails', () => {
  const depth = elevation(2)
  for (const x of [1.04, 1.79, 2.54]) {
    for (const y of [4, 8, 11.7, 12.5, 13.8]) assert.ok(Math.abs(depth(x, y) + 0.235) < 0.01)
    for (const y of [6.8, 10]) assert.ok(Math.abs(depth(x, y) + 0.115) < 0.01)
    for (const y of [12.08, 13.05]) assert.ok(Math.abs(depth(x, y) + 0.17) < 0.01)
    assert.ok(Math.abs(depth(x + 0.29, 10)) < 0.01)
  }
})

test('a shallow arch clears the doors below the deeper barrel', () => {
  const depth = elevation(4)
  assert.ok(Math.abs(depth(6.15, 3.6) + 2.17) < 0.01)
  for (const x of [4.3, 8]) assert.ok(Math.abs(depth(x, 3.6) + 1.87) < 0.01)
  assert.ok(depth(6.15, 4) > depth(5.4, 4))
})

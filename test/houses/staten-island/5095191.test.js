import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Batch } from '../../../src/tiles.js'
import { drawStudy } from '../../../src/study.js'
import { TILE } from '../../../src/geo.js'
import { indexSurface } from '../../../src/surfaces.js'
import spec from '../../../surveys/5095191.json' with { type: 'json' }

function localMesh(edge) {
  const mesh = new Batch()
  drawStudy(mesh, spec)
  const { position, index, detail } = mesh.pack()
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 12000 * 3)
  const [[x0, z0], [x1, z1]] = spec.ring.slice(edge)
  const span = Math.hypot(x1 - x0, z1 - z0)
  const u = (x1 - x0) / span, v = (z1 - z0) / span
  for (let i = 0; i < position.length; i += 3) {
    const x = position[i] - x0 * TILE / 4096, z = position[i + 2] - z0 * TILE / 4096
    position.set([u * x + v * z, position[i + 1] + 0.68, u * z - v * x], i)
  }
  return { position, index }
}

test('Holy Family: folded corner, crossed roofs and glazed entrance', () => {
  const { position, index } = localMesh(0)
  const at = indexSurface(position, index)
  function check(x, z, h) {
    assert.ok(Math.abs(at(x, z) - h) < 0.05, `${x},${z}: ${at(x, z)} vs ${h}`)
  }
  check(18.08, 2.34, 4.03)
  check(0.64, -29.02, 4.03)
  check(11.06, -0.65, 9.85)
  check(24.84, -14.25, 9.96)
  check(10.76, -14.25, 18.02)
  check(10.05, 0.15, 0.06)
  assert.equal(at(20, 18, -2), -2)
})

// Look squarely at the given ring edge. The closest surface must be the
// glass or frame itself, not a solid wall with a pane floating over it.
function elevation(edge) {
  const { position, index } = localMesh(edge)
  for (let i = 0; i < position.length; i += 3) {
    const height = position[i + 1]
    position[i + 1] = position[i + 2]
    position[i + 2] = height
  }
  const at = indexSurface(position, index)
  return (x, y, depth) => assert.ok(Math.abs(at(x, y) - depth) < 0.01, `${x},${y}: ${at(x, y)} vs ${depth}`)
}

test('Holy Family: recessed gable, four doors between sidelights and wide center on the folded return', () => {
  const east = elevation(0)
  for (const x of [2.33, 4.57, 6.78]) east(x, 1.8, -0.18)
  east(8.5, 6.91, 0)
  east(9.5, 6.91, -0.18)
  east(11, 6.91, -0.058)
  east(12.5, 6.91, -0.18)
  east(11, 8.7, -0.18)
  for (const x of [9.24, 9.9, 10.8, 11.7, 12.7, 13.3]) east(x, 1.5, -0.31)
  for (const x of [9.48, 10.4, 11.32, 12.24, 13.12]) east(x, 1.5, -0.24)
  east(10.38, 2.7, -0.231)
  east(11.3, 2.7, -0.296)
  const folded = elevation(2)
  for (const y of [0.4, 1.5, 2.3, 3.1]) {
    folded(6.2, y, -0.09)
    folded(6.34, y, -0.18)
    folded(7.99, y, -0.09)
  }
  folded(6.34, 1.12, 0)
  for (const y of [2.05, 2.78]) folded(6.34, y, -0.075)
})

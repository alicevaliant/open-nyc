import { test } from 'node:test'
import assert from 'node:assert/strict'
import { TILE } from '../../../src/geo.js'
import { Batch } from '../../../src/tiles.js'
import { drawStudy } from '../../../src/study.js'
import { indexSurface } from '../../../src/surfaces.js'
import spec from '../../../surveys/3108829.json' with { type: 'json' }

function localMesh() {
  const mesh = new Batch()
  drawStudy(mesh, spec)
  const { position, index, detail } = mesh.pack()
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length > 0 && index.length <= 36000)
  const [x, z] = spec.ring[0]
  const dx = spec.ring[5][0] - x, dz = spec.ring[5][1] - z
  const span = Math.hypot(dx, dz)
  for (let i = 0; i < position.length; i += 3) {
    const a = position[i] - x * TILE / 4096, b = position[i + 2] - z * TILE / 4096
    position.set([(a * dx + b * dz) / span, position[i + 1] + 0.73, (a * dz - b * dx) / span], i)
  }
  return { position, index }
}

test('203 East 37th Street: packed heights above the forecourt', () => {
  const { position, index } = localMesh()
  const at = indexSurface(position, index)
  function probe(x, depth, height) {
    assert.ok(Math.abs(at(x, depth) - height) < 0.035, `${x},${depth}: ${at(x, depth)} vs ${height}`)
  }
  probe(1.355, 0.21, 12.59)
  probe(7.7, 0.21, 12.68)
  probe(4.525, 2.71, 13.61)
  probe(1, 3.52, 11.66)
  probe(7.85, 3.52, 11.745)
  probe(4, 4, 12.46)
  probe(4, 13, 12.32)
  for (let i = 0; i < 14; i++) probe(4, -1.74 + (i + 0.5) * 3.8 / 14, (i + 1) * 2.71 / 14)
})

test('203 East 37th Street: recessed wing lights and six raised panels in the right door', () => {
  const { position, index } = localMesh()
  // Cast from the street; a continuous wall or band would mask the insets.
  for (let i = 0; i < position.length; i += 3) {
    const height = position[i + 1]
    position[i + 1] = -position[i + 2]
    position[i + 2] = height
  }
  const front = indexSurface(position, index)
  for (const x of [1.355, 7.7]) {
    assert.ok(Math.abs(front(x, 3.6) + 0.15) < 0.005)
    for (const c of [x - 0.615, x + 0.615]) {
      for (const h of [3.6, 4.6]) assert.ok(Math.abs(front(c, h) + 0.3) < 0.005)
    }
    assert.ok(Math.abs(front(x, 8.4) + 0.3) < 0.005)
  }
  for (const h of [0.81, 1.55]) {
    for (const x of [7.38, 7.7, 8.02]) {
      assert.ok(Math.abs(front(x, h) + 0.265) < 0.005)
      assert.ok(front(x, h) - front(x + 0.16, h) > 0.03)
    }
  }
})

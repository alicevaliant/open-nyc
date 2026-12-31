import { test } from 'node:test'
import assert from 'node:assert/strict'
import { TILE } from '../../../src/geo.js'
import { Batch } from '../../../src/tiles.js'
import { drawStudy } from '../../../src/study.js'
import { indexSurface } from '../../../src/surfaces.js'
import spec from '../../../surveys/3253001.json' with { type: 'json' }

test('New Lots Community Church: packed heights above the forecourt', () => {
  const mesh = new Batch()
  drawStudy(mesh, spec)
  const { position, index, detail } = mesh.pack()
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length > 0 && index.length <= 36000)
  const [x, z] = spec.ring[0]
  const dx = spec.ring[1][0] - x, dz = spec.ring[1][1] - z
  const span = Math.hypot(dx, dz)
  for (let i = 0; i < position.length; i += 3) {
    const a = position[i] - x * TILE / 4096, b = position[i + 2] - z * TILE / 4096
    position.set([(a * dx + b * dz) / span, position[i + 1] + 0.73, (a * dz - b * dx) / span], i)
  }
  const at = indexSurface(position, index)
  function probe(x, depth, height) {
    assert.ok(Math.abs(at(x, depth) - height) < 0.035, `${x},${depth}: ${at(x, depth)} vs ${height}`)
  }
  probe(6.51, 12, 12.25) // nave ridge
  probe(2, 12, 9.63)
  probe(11, 12, 9.72)
  probe(4.35, 2, 13.69) // square stage ledge
  probe(6.55, 1.9, 22.78)
  probe(6.55, -0.92, 0.15)
})

// Turn the packed mesh on its side for horizontal rays normal to each wall.
function projection(edge) {
  const mesh = new Batch()
  drawStudy(mesh, spec)
  const { position, index } = mesh.pack()
  const [x, z] = spec.ring[edge], [ex, ez] = spec.ring[(edge+1)%4]
  const dx = ex-x, dz = ez-z, span = Math.hypot(dx, dz)
  for (let i = 0; i < position.length; i += 3) {
    const a = position[i] - x*TILE/4096, b = position[i+2] - z*TILE/4096
    position.set([(a*dx + b*dz)/span, (b*dx - a*dz)/span, position[i+1]+0.73], i)
  }
  return indexSurface(position, index)
}

test('each cemetery-side opening has recessed glass and one kicked-out lower left leaf', () => {
  const at = projection(3)
  for (const x of [2.94, 6.9, 10.91, 14.96]) {
    for (const h of [2.2, 3.6, 5.95]) assert.ok(Math.abs(at(x+0.32, h) + 0.065) < 0.01)
    const toe = at(x-0.32, 2.2), upper = at(x-0.32, 2.65)
    assert.ok(toe > 0.2 && upper > 0 && upper < 0.08)
    assert.ok(at(x-0.32, 3.6) < -0.055)
    assert.ok(at(x+0.32, 4.36) > -0.01) // shared midrail
  }
})

test('belfry blades fall outwards between raised jambs', () => {
  const at = projection(0)
  for (let j = 0; j < 22; j++) {
    const y = 15.04+j*(17.62-15.04)/22
    assert.ok(Math.abs(at(6.55, y+0.02) + 0.22) < 0.01)
    assert.ok(at(6.55, y+0.1) < -0.29)
  }
  assert.ok(at(7.04, 15.28) > -0.21)
})

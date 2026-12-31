import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Batch } from '../../../src/tiles.js'
import { drawStudy } from '../../../src/study.js'
import { TILE } from '../../../src/geo.js'
import { indexSurface } from '../../../src/surfaces.js'
import spec from '../../../surveys/1087066.json' with { type: 'json' }

function localMesh() {
  const mesh = new Batch()
  drawStudy(mesh, spec)
  const { position, index, detail } = mesh.pack()
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 36000)
  const [x, z] = spec.ring[0], [X, Z] = spec.ring[1]
  const span = Math.hypot(X - x, Z - z), u = (X - x) / span, v = (Z - z) / span
  const glass = []
  for (let i = 0; i < position.length; i += 3) {
    const dx = position[i] - x * TILE / 4096, dz = position[i + 2] - z * TILE / 4096
    const p = [dx * u + dz * v, position[i + 1] + 0.68, dz * u - dx * v]
    position.set(p, i)
    if (detail[i + 2] > 9.125) glass.push(p)
  }
  return { position, index, glass }
}

test('450 West 37th Street: recessed lobby behind a broad canopy and staggered roof decks', () => {
  const { position, index, glass } = localMesh()
  const at = indexSurface(position, index)
  const close = (x, z, y) => assert.ok(Math.abs(at(x, z) - y) < 0.05, `${at(x, z)} vs ${y}`)
  close(6, -3, 26.25)
  close(3, -8, 45.52)
  close(11, -10, 51.3)
  close(13, -17, 47.42)
  close(19, -21, 40.92)
  close(10, -27, 8.22)
  close(10, 3.04, 4.13)
  assert.equal(at(10, 3.3, -2), -2)
  assert.ok(glass.some(([x, y, z]) => x > 7 && x < 16 && y > 2.7 && z < -0.54))
  assert.ok(glass.every(([, y]) => y < 3))
})

test('450 West 37th Street: channels behind projecting rails and six sloping grille blades', () => {
  const { position, index } = localMesh()
  // Read the outermost surface looking into the wall at a given height.
  for (let i = 0; i < position.length; i += 3) {
    const y = position[i + 1]
    position[i + 1] = position[i + 2]
    position[i + 2] = y
  }
  const depth = indexSurface(position, index)
  for (const y of [6, 10, 14, 18, 23]) {
    assert.ok(Math.abs(depth(6, y)) < 0.025)
    const rib = depth(9.5, y)
    assert.ok(rib < -0.38 && rib > -0.5)
  }
  for (const y of spec.fit.rails.slice(1, -1)) {
    assert.ok(Math.abs(depth(9.5, y) + 0.3) < 0.015)
  }
  for (let i = 0; i < 6; i++) {
    const y = 11.025 + 0.1 * i
    assert.ok(depth(18, y) > depth(18, y + 0.05) + 0.06)
    assert.ok(Math.abs(depth(18, y + 0.071) - 0.06) < 0.01)
  }
})

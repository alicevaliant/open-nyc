import test from 'node:test'
import assert from 'node:assert/strict'
import { Batch } from '../../../src/tiles.js'
import { TILE } from '../../../src/geo.js'
import { indexSurface } from '../../../src/surfaces.js'
import { draw } from '../../../src/houses/manhattan/1016880.js'
import spec from '../../../surveys/1016880.json' with { type: 'json' }

test('51 Madison: five grouped lights under the band; the notched terrace stops below the next stack', () => {
  const batch = new Batch()
  draw(batch, spec)
  const { index, position, detail } = batch.pack()
  assert.ok(index.length <= 36000 && position.every(Number.isFinite) && detail.every(Number.isFinite))
  const span = Math.hypot(44, 24), local = position.slice(), panes = new Set()
  for (let i = 0; i < position.length; i += 3) {
    const dx = position[i] - 3277 * TILE / 4096, dz = position[i + 2] + 7097 * TILE / 4096
    const x = (44 * dx + 24 * dz) / span, z = (44 * dz - 24 * dx) / span, y = position[i + 1] + 0.68
    local.set([x, y, z], i)
    assert.ok(y <= 60.61)
    if (x > 1 && x < 22 && Math.abs(z + 0.21) < 0.01 && detail[i + 2] > 9.1 && y > 42 && y < 45)
      panes.add(Math.round(x * 100))
  }
  assert.deepEqual([...panes].sort((x, y) => x - y), [322, 472, 787, 937, 997, 1147, 1207, 1357, 1720, 1870])
  const surface = indexSurface(local, index)
  assert.ok(Math.abs(surface(10, -6) - 58.84) < 0.01)
  assert.equal(surface(27, -3, -2), -2)
  assert.ok(Math.abs(surface(10, 0.21) - 50.25) < 0.01)
})

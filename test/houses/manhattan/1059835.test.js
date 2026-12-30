import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Batch } from '../../../src/tiles.js'
import { drawStudy } from '../../../src/study.js'
import { TILE } from '../../../src/geo.js'
import { indexSurface } from '../../../src/surfaces.js'
import spec from '../../../surveys/1059835.json' with { type: 'json' }

test('61 Claremont Avenue: Riverside recess, central seven, wings and four upper levels', () => {
  const batch = new Batch()
  drawStudy(batch, spec)
  const { position, index, detail } = batch.pack()
  assert.ok(index.length <= 3 * 12000 && position.every(Number.isFinite) && detail.every(Number.isFinite))
  const [a, b] = spec.ring
  const dx = b[0] - a[0], dz = b[1] - a[1], w = Math.hypot(dx, dz)
  const glass = []
  for (let i = 0; i < position.length; i += 3) {
    const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
    const p = [(dx * x + dz * z) / w, position[i + 1] + 0.68, (dz * x - dx * z) / w]
    position.set(p, i)
    if (detail[i + 2] > 9.125) glass.push(p)
  }
  const at = indexSurface(position, index)
  const close = (x, d, h) => assert.ok(Math.abs(at(x, d, -2) - h) < 0.04, `${x},${d}: expected ${h}`)
  close(2, 15, 54.28)
  close(20, 2, 68.76)
  close(6, 8, 68.76)
  close(10, 16, 73.58)
  close(25, 16, 78.18)
  close(25, 31, 81.9)
  close(24, 44, 83.22)
  close(15, -1.5, -2)
  assert.equal(glass.filter(([, h, d]) => h > 6 && d < -1).length, 7 * 18 * 4)
  assert.equal(glass.filter(([, h, d]) => h > 6 && d > 4).length, 2 * 3 * 4 * 4)
  const lobby = glass.filter(([, h]) => h < 5)
  assert.ok(lobby.length && lobby.every(([, , d]) => d > 2.3))
})

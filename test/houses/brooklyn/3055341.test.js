import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Batch } from '../../../src/tiles.js'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/brooklyn/3055341.js'
import { indexSurface } from '../../../src/surfaces.js'
import spec from '../../../surveys/3055341.json' with { type: 'json' }

test('Lafayette Avenue: pitched nave and short crest above a blind middle arch', () => {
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
    const x = dx * u + dz * v, z = dz * u - dx * v, h = position[i + 1] + 0.9
    position.set([x, h, z], i)
    if (detail[i + 2] > 9.125) glass.push([x, h, z])
  }
  const at = indexSurface(position, index)
  const close = (a, b) => assert.ok(Math.abs(a - b) < 0.05, `${a} vs ${b}`)
  close(at(7.42, -13), 18.37)
  close(at(3, -12), 15.07)
  close(at(12, -12), 14.92)
  close(at(7.3, -0.4), 19.6)
  close(at(7.33, 8.42), 4.22)
  close(at(6.3, 8.42), 3.54)
  assert.equal(at(7.33, 9.2, -2), -2)
  const high = glass.filter(([, y, z]) => y > 10 && z > 0)
  for (const axis of [2.64, 6.08, 8.58, 12.02]) {
    assert.ok(high.some(([x, h]) => Math.abs(x - axis) < 0.02 && h > 11.95))
  }
  assert.ok(high.every(([x]) => Math.abs(x - 7.33) > 0.6))

  // Probe the packed front elevation along z, not the plan view. Both
  // scalloped hoods are continuous over their joints; only the taller lower
  // light is divided. Two separate blind arches meet under the crest.
  const front = position.slice()
  for (let i = 0; i < front.length; i += 3) {
    front[i+1] = position[i+2]
    front[i+2] = position[i+1]
  }
  const depth = indexSurface(front, index)
  for (const s of [-1,1]) {
    close(depth(7.33+s*0.627,12.04), 0.265)
    close(depth(7.33+s*0.74,7.89), 0.265)
    close(depth(7.33+s*1.073,6.68), 0.035)
    close(depth(7.33+s*0.27,17.24), 0)
  }
  close(depth(7.33,6.41), 0.115)
  close(depth(7.33,7.52), 0.115)
  close(depth(7.33,17.15), 0.173)
})

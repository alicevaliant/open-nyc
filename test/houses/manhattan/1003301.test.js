import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Batch } from '../../../src/tiles.js'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/manhattan/1003301.js'
import { indexSurface } from '../../../src/surfaces.js'
import spec from '../../../surveys/1003301.json' with { type: 'json' }

test('Market Street: arch, shaded lower lights, stoop and stepped roof', () => {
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
    const x = dx * u + dz * v, z = dz * u - dx * v, h = position[i + 1] + 0.68
    position.set([x, h, z], i)
    if (detail[i + 2] > 9.125) glass.push([x, h, z])
  }
  const at = indexSurface(position, index)
  const close = (a, b) => assert.ok(Math.abs(a - b) < 0.05, `${a} vs ${b}`)
  close(at(4, -1), 16.56)
  close(at(4, -10), 16.03)
  close(at(7, -21.42), 15.77)
  assert.equal(at(4, -17, -2), -2)
  assert.equal(at(5.6, -21.67, -2), -2)
  close(at(7.1, 1.1), 1.16)
  close(at(7.1, 2.9), 1.16 / 7)
  close(at(7.1, 0.426), 16.72)
  assert.equal(at(7.1, 3.2, -2), -2)
  // The upper left meeting rail is visibly below the pane midpoint.
  const upperLeft = glass.filter(([x, h]) => x < 2.6 && h > 13)
  assert.equal(upperLeft.filter(([, h]) => Math.abs(h - 14.12) < 0.01).length, 4)
  const fan = glass.filter(([, h]) => h < 5)
  assert.equal(fan.length, 32 * 3)
  close(Math.max(...fan.map(([, h]) => h)), 4.734)
  close(Math.min(...fan.map(([x]) => x)), 6.186)
  close(Math.max(...fan.map(([x]) => x)), 8.054)
  for (const [a, b] of [[6, 9], [10, 13], [13, 16]]) {
    const panes = glass.filter(([, h]) => h > a && h < b)
    assert.equal(panes.length, 3 * 8)
  }
})

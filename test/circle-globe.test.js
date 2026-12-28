import assert from 'node:assert/strict'
import test from 'node:test'
import { Batch } from '../src/tiles.js'
import { TILE, project } from '../src/geo.js'
import { globe, shells } from '../src/circle-globe.js'
import parts from '../surveys/circle-parts.json' with { type: 'json' }

const tower = parts.find((p) => p.part === 170)
const m = new Batch()
globe(m, tower)
const { position, index, detail } = m.pack()

test('1 CPW: measured main and mechanical roofs; finite, bounded additions', () => {
  assert.equal(tower.bin, 1027191)
  assert.equal(shells[170].top, 173.4 - 0.68)
  assert.ok(index.length / 3 < 9000)
  assert.ok(index.every((id) => id < position.length / 3))
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  const highest = Math.max(...position.filter((_, i) => i % 3 === 1))
  assert.ok(Math.abs(highest - (177.8 - 0.68)) < 0.001)
})

test('six projecting CPW panes over three pairs of doors, facing away from the shell', () => {
  const [a, b] = [tower.r[13], tower.r[12]]
  const dx = b[0] - a[0],
    dz = b[1] - a[1],
    span = Math.hypot(dx, dz)
  const unit = TILE / 4096
  const panes = [],
    doors = []
  for (let i = 0; i < position.length; i += 3) {
    const x = position[i] - a[0] * unit,
      z = position[i + 2] - a[1] * unit
    const along = (x * dx + z * dz) / span,
      out = (z * dx - x * dz) / span
    if (along <= 0 || along >= span * unit) continue
    if (Math.abs(out - 0.18) < 0.001 && position[i + 1] === 5.25 && detail[i + 2] === 9.375)
      panes.push(along)
    if (Math.abs(out - 0.13) < 0.001 && Math.abs(position[i + 1] - 0.28) < 0.001) doors.push(along)
  }
  assert.equal(panes.length, 6 * 2)
  assert.equal(doors.length, 3 * 3 * 2)
  assert.ok(Math.abs((panes[1] - panes[0]) / (panes[2] - panes[0]) - 0.76) < 0.001)
})

test('silver sphere tracks the map artwork north of the circle, not the central monument', () => {
  const { x, z } = project(-73.9817311, 40.7687861)
  let ribs = 0,
    post = false
  for (let i = 0; i < position.length; i += 3) {
    const r = Math.hypot(position[i] - x, position[i + 2] - z)
    if (r > 7) continue
    const y = position[i + 1]
    if (r < 1 && y < -0.68) post = true
    if (Math.abs(Math.hypot(r, y - 8.12) - 4.57) < 0.4) ribs++
  }
  assert.ok(ribs > 1000 && post)
})

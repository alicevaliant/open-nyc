import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Batch } from '../../../src/tiles.js'
import { drawStudy } from '../../../src/study.js'
import { TILE } from '../../../src/geo.js'
import { indexSurface } from '../../../src/surfaces.js'
import spec from '../../../surveys/1034795.json' with { type: 'json' }

test('West 54th: raked roof, sash heads, open skyline and bow above the existing shop', () => {
  const m = new Batch()
  drawStudy(m, spec)
  const { position, index, detail } = m.pack()
  const [a, b] = spec.ring, unit = TILE / 4096
  const w = Math.hypot(b[0] - a[0], b[1] - a[1])
  const u = (b[0] - a[0]) / w, v = (b[1] - a[1]) / w
  const local = position.slice()
  for (let i = 0; i < local.length; i += 3) {
    const x = position[i] - a[0] * unit, z = position[i + 2] - a[1] * unit
    local.set([u*x + v*z, position[i+1] + 0.68, u*z - v*x], i)
  }
  const at = indexSurface(local, index)
  assert.ok(index.length / 3 <= 12000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  const close = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)
  close(at(2, -1), 17.5927)
  close(at(2, -13), 16.9731)
  close(at(2, 1.3), 9.675)
  close(at(2, 0.83), 17.69)
  close(at(6, 0.24), 18.63)
  for (let i = 0; i < local.length; i += 3) {
    if (local[i + 1] < 4.27) assert.ok(local[i + 2] < 0.001, 'keep the storefront clear')
  }
  const caps = []
  for (let i = 0; i < local.length; i += 3) {
    if (detail[i+2] > 9.125 && local[i+1] > 15) caps.push(local[i])
  }
  for (const x of [1.81, 3.51, 5.26]) assert.ok(caps.some(t => Math.abs(t-x) < 0.005))
})

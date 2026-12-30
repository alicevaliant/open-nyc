import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Batch } from '../../../src/tiles.js'
import { drawStudy } from '../../../src/study.js'
import { indexSurface } from '../../../src/surfaces.js'
import { TILE } from '../../../src/geo.js'
import spec from '../../../surveys/1080939.json' with { type: 'json' }

test('433 West 47th: panelled door, divided sashes, iron beds and two raised roof masses', () => {
  const batch = new Batch()
  drawStudy(batch, spec)
  const { position, detail, index } = batch.pack()
  assert.ok(index.length / 3 < 12000 && position.every(Number.isFinite))
  const [a, b] = spec.ring, unit = TILE / 4096
  const u = (b[0] - a[0]) / Math.sqrt(157), v = (b[1] - a[1]) / Math.sqrt(157)
  const local = position.slice(), panes = []
  for (let i = 0; i < position.length; i += 3) {
    const x = position[i] - a[0] * unit, z = position[i + 2] - a[1] * unit
    local.set([u * x + v * z, position[i + 1] + 0.68, u * z - v * x], i)
    if (detail[i + 2] > 9.125 && Math.abs(local[i + 1] - 3.76) < 0.002) panes.push(local[i])
  }
  const at = indexSurface(local, index)
  const close = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)
  for (const [x, z, h] of [[1, -1, 13.15], [1, -11, 12.35], [4.6, -6, 15.28],
    [4, -10, 17.2], [1, 1.21, 1.116], [2.75, 0.53, 3.22]]) close(at(x, z), h)
  close(at(2.8, 1), 0.015)
  assert.equal(at(2.8, 1.3), -Infinity)
  assert.equal(panes.length, 6)
  panes.sort((a, b) => a - b)
  for (const i of [0, 1, 2]) close((panes[i * 2] + panes[i * 2 + 1]) / 2, 1.89033 * (i + 0.5))
})

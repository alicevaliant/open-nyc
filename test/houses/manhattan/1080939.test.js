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
  const { position, detail, index, overhangs } = batch.pack()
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

  // The lantern, not the pale pulls or the glass upstairs, uses the lamp material.
  const mid = Math.sqrt(157) * unit / 2
  const front = local.slice(), oblique = local.slice()
  let lamp = 0
  for (let i = 0; i < local.length; i += 3) {
    const x = local[i] - mid, y = local[i + 1], z = local[i + 2]
    if (detail[i + 2] === 9) {
      assert.ok(Math.abs(x) < 0.151 && y > 2.859 && y < 3.171 && z > 0.289 && z < 0.531)
      lamp++
    }
    // Swap height and depth for facade rays. The camera is 3.41 m right and 5.18 m out.
    front.set([x, z, y], i)
    oblique.set([x - 0.659 * z, z, y], i)
  }
  assert.ok(lamp > 0)
  const depth = indexSurface(front, index)
  for (const s of [-1, 1]) {
    close(depth(s * 0.082, 1), -0.015)
    for (const x of [s * 0.268, s * 0.694]) {
      for (const y of [0.55, 1.09, 1.8]) close(depth(x, y), -0.088)
      for (const y of [0.92, 1.25]) close(depth(x, y), -0.12)
    }
  }
  const side = indexSurface(oblique, index)
  close(side(-0.481, 1.25), -0.12)
  for (const x of [-1.89033, 0, 1.89033]) {
    for (const y of [3.76, 6.86, 9.96]) {
      close(side(x, y + 0.4), -0.13)
      close(side(x, y + 0.77), -0.069)
      close(side(x, y + 1.14), -0.13)
    }
  }
  const walk = indexSurface(local, index, Infinity, overhangs)
  for (const z of [0.15, 0.22, 0.35, 0.53, 1.24]) close(walk(2.8, z, -Infinity, -0.68), 0.015)
  close(walk(2.8, -0.2, -Infinity, -0.68), 13.15)
})

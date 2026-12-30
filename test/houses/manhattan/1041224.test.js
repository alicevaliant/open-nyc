import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Batch } from '../../../src/tiles.js'
import { studiesFor } from '../../../src/study.js'
import { TILE } from '../../../src/geo.js'
import { indexSurface } from '../../../src/surfaces.js'
import spec from '../../../surveys/1041224.json' with { type: 'json' }

test('East 68th: three octagons, two taller stacks of sashes and a rising roof', () => {
  const m = new Batch()
  const match = studiesFor('4825,6156')
  const ring = [[7037,-13455],[7072,-13435],[7042,-13381],[7028,-13389],[7026,-13385],
    [7005,-13396],[7037,-13455]].map(([x,z]) => ({ x: x - 4096, y: z + 16384 }))
  const feature = { id: 2653457230, extent: 4096, properties: { render_height: 24, render_min_height: 0 } }
  match(feature, [ring], 1041224)(m)
  ring[1].x++
  assert.equal(match(feature, [ring], 1041224), undefined)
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
  function glass(x, y, z) {
    for (let i = 0; i < local.length; i += 3) {
      if (detail[i+2] > 9.125 && Math.hypot(local[i] - x, local[i+1] - y, local[i+2] - z) < 0.003) return true
    }
    return false
  }
  for (const x of [1.91, 5.57, 9.18]) {
    assert.ok(glass(x + 0.41, 17.16, 0.057))
    assert.ok(glass(x + 0.66, 16.89, 0.057))
    assert.ok(glass(x - 0.73, 5.9, 0.058))
  }
  for (const x of [13, 15.67]) {
    for (const y of [5.86, 8.59, 11.73, 15.12]) assert.ok(glass(x - 0.56, y, 0.058))
  }
  close(at(9, -9), 24.39)
  close(at(9, -0.4), 18.78)
  for (const z of [4.3, 10.94, 21.93]) close(at(1.5, -z), 23.12)
})

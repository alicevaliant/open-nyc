import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Batch } from '../../../src/tiles.js'
import { drawStudy } from '../../../src/study.js'
import { TILE } from '../../../src/geo.js'
import { indexSurface } from '../../../src/surfaces.js'
import spec from '../../../surveys/1001675.json' with { type: 'json' }

function plazaMesh() {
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
  return { local, index, detail, position, center: w * unit / 2 }
}

test('St Andrew: colonnade, belfry, five nave lights and rear pitched return', () => {
  const { local, index, detail, position } = plazaMesh()
  const at = indexSurface(local, index)
  assert.ok(index.length / 3 <= 12000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  const close = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)
  function glass(x, y, z) {
    for (let i = 0; i < local.length; i += 3) {
      if (detail[i + 2] > 9.125 && Math.hypot(local[i] - x, local[i + 1] - y, local[i + 2] - z) < 0.003) return true
    }
    return false
  }
  const nave = x => 21.412 - 0.434 * Math.abs(x - 11.586)
  for (const x of [2, 7, 11.586, 17, 20]) close(at(x, -15), nave(x))
  close(at(10, -32), nave(10))
  close(at(-4, -16), 9.27)
  close(at(11.66, -3.67), 40.04)
  close(at(9.5, -3.67), 34.288)
  close(at(10, 1.7), 0.22)
  assert.equal(at(10, 2.4, -2), -2)
  for (const x of [7.4, 11.6, 15.8]) assert.ok(glass(x - 0.7, 9.57, -1.49))
  const side = [...local].filter((x,i) => i%3 === 0 && x > 23 &&
    detail[i+2] > 9.125 && Math.abs(local[i+1] - 15.08) < 0.002)
  assert.equal(new Set(side.map(x => x.toFixed(4))).size, 5)
})

test('St Andrew: two recessed figures and the raised winged oval face the plaza', () => {
  const { local, index, center } = plazaMesh()
  // Cast toward the front elevation, not down onto the roof.
  for (let i = 0; i < local.length; i += 3) {
    const y = local[i+1]
    local[i+1] = local[i+2]
    local[i+2] = y
  }
  const depth = indexSurface(local, index)
  for (const x of [2.64,20]) {
    const back = depth(x,10.6)
    assert.ok(back > -0.6 && back < -0.4)
    assert.ok(depth(x,8.6) > back + 0.4)
    assert.ok(depth(x+0.75,8.6) > 0.1)
    assert.ok(depth(x+0.53,8.6) < -0.4)
  }
  const lip = depth(center+0.76,18.87)
  assert.ok(lip > depth(center,18.87) + 0.12)
  for (const s of [-1,1]) {
    const wing = depth(center+s*2.45,18.8)
    assert.ok(wing > depth(center+s*4.2,18.8) + 0.13 && wing < lip)
  }
})

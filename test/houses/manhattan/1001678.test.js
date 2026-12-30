import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Batch } from '../../../src/tiles.js'
import { drawStudy } from '../../../src/study.js'
import { TILE } from '../../../src/geo.js'
import { indexSurface } from '../../../src/surfaces.js'
import spec from '../../../surveys/1001678.json' with { type: 'json' }

test('150 Park Row: paired lights, horizontal ribbons and stepped court', () => {
  const m = new Batch()
  drawStudy(m, spec)
  const { position, index, detail } = m.pack()
  assert.ok(index.length <= 3 * 12000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  const [a,b] = spec.ring, unit = TILE / 4096
  const w = Math.hypot(b[0] - a[0], b[1] - a[1])
  const u = (b[0] - a[0]) / w, v = (b[1] - a[1]) / w
  const local = position.slice()
  const glass = []
  for (let i = 0; i < local.length; i += 3) {
    const x = position[i] - a[0] * unit, z = position[i+2] - a[1] * unit
    const p = [u*x + v*z, position[i+1] + 0.68, v*x - u*z]
    local.set(p, i)
    if (detail[i+2] > 9.125) glass.push(p)
  }
  const at = indexSurface(local, index)
  const close = (actual, expected) =>
    assert.ok(Math.abs(actual - expected) < 0.025, `${actual} vs ${expected}`)
  close(at(15,-6),38.2)
  close(at(28,5),38.2)
  close(at(7,21),13.67)
  close(at(12,6),39.68)
  close(at(2,11),45.2)
  close(at(5,0.5),45.2)
  assert.equal(at(8,-7,-2),-2)
  for (const y of [38.25,32.85,27.27,21.69,11.4,7.58,3.88]) {
    const row = glass.filter(([,h,d]) => Math.abs(h-y+0.5) < 0.002 && Math.abs(d+0.059) < 0.002)
    assert.equal(row.length,10)
    close((row[0][0]+row.at(-1)[0])/2,4.59)
  }
  const right = glass.filter(([x,,d]) => x > 24 && d < 1)
  assert.equal(right.length,2*11*4)
  const west = glass.filter(([x,,d]) => x < -17 && Math.abs(d - 21.698) < 0.002)
  assert.equal(west.length,8*4)
  close(at(-20,22.5),38.2)
  close(at(-20.5,20.5),13.67)
})

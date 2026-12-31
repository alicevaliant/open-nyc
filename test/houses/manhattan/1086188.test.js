import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Batch } from '../../../src/tiles.js'
import { drawStudy } from '../../../src/study.js'
import { TILE } from '../../../src/geo.js'
import { indexSurface } from '../../../src/surfaces.js'
import spec from '../../../surveys/1086188.json' with { type: 'json' }

test('237 Thompson: vault across Sullivan, low eastern wing and south terrace', () => {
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
  for (const x of [4, 9, 14.236, 19, 24]) {
    close(at(x+0.14, 20), 44.748-13.679+Math.sqrt(13.679**2 - (x-14.236)**2))
  }
  close(at(12,42),39.12)
  close(at(12,49),13.89)
  close(at(31,15),18.01)
  for (const y of [4.47,14.41,18.5,22.57,26.65]) {
    const row = glass.filter(([,h,d]) => Math.abs(h-y) < 0.002 && Math.abs(d+0.075) < 0.002)
    assert.equal(row.length,10)
    for (let i = 0; i < 5; i++) close((row[2*i][0] + row[2*i+1][0])/2,6.33+3.57*i)
  }
  close(at(15, -0.6), 0.105)

  // Sample outwards from the Sullivan wall instead of down onto the roof.
  for (let i = 0; i < local.length; i += 3) {
    const h = local[i+1]
    local[i+1] = -local[i+2]
    local[i+2] = h
  }
  const front = indexSurface(local, index)
  for (const x of [6.33,9.9,13.47,17.04,20.61]) {
    close(front(x+1.35,15.5),0.29)
    close(front(x+1,15.5),0.165)
    close(front(x,15.5),0.075)
    close(front(x,11.39),0.76)
  }
  for (const [x,y] of [[6.33,31.18],[9.9,31.18],[20.61,27.21]]) {
    assert.ok(front(x,y+0.04) > 0.44)
    assert.ok(front(x,y+0.46) < 0.2)
  }
  for (const x of [13.47,17.04,20.61]) assert.ok(front(x,31.22) < 0.15)
})

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Batch } from '../../../src/tiles.js'
import { drawStudy } from '../../../src/study.js'
import { TILE } from '../../../src/geo.js'
import { indexSurface } from '../../../src/surfaces.js'
import spec from '../../../surveys/1001355.json' with { type: 'json' }

test('8 Beekman: the lower court opens to the street, with a second enclosed well and paired sashes', () => {
  const m = new Batch()
  drawStudy(m, spec)
  const { position, index, detail } = m.pack()
  assert.ok(index.length / 3 <= 12000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  const [a, b] = spec.ring, unit = TILE / 4096
  const theta = Math.atan2(b[1] - a[1], b[0] - a[0])
  const u = Math.cos(theta), v = Math.sin(theta), local = position.slice()
  for (let i = 0; i < local.length; i += 3) {
    const x = position[i] - a[0]*unit, z = position[i+2] - a[1]*unit
    local.set([u*x + v*z, position[i+1] + 0.68, u*z - v*x], i)
  }
  const at = indexSurface(local, index)
  const close = (a, b) => assert.ok(Math.abs(a-b) < 0.01, `${a} vs ${b}`)
  const vertex = (x,y,z,kind) => {
    for (let i = 0; i < local.length; i += 3) {
      if ((kind === undefined || detail[i+2] === kind) &&
          Math.hypot(local[i]-x, local[i+1]-y, local[i+2]-z) < 0.005) return true
    }
    return false
  }
  close(at(9, -2), 49.55)
  close(at(13, -6), 52.43)
  close(at(24, -3), 16.55)
  close(at(27, -15), 11.56)
  close(at(37, -4), 50.06)
  close(at(32, -18), 50.89)
  close(at(39, -18), 48.17)
  close(at(39, -25), 47.27)
  for (const x of [4.55,11.16,17.7,30.35,36.31,42.38]) {
    for (const y of [11.85,19.95,35.89,44.15]) {
      assert.ok(vertex(x-1.62,y,.085,9.375))
      assert.ok(vertex(x+.4,y,.085,9.375))
    }
  }
  assert.ok(vertex(.4,52.66,-.37))
})

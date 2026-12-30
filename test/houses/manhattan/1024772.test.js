import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Batch } from '../../../src/tiles.js'
import { drawStudy } from '../../../src/study.js'
import { TILE } from '../../../src/geo.js'
import { indexSurface } from '../../../src/surfaces.js'
import spec from '../../../surveys/1024772.json' with { type: 'json' }

test('219 West 48th: upper loggia, unequal stacks, split entry, canopy and low rear', () => {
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
  close(at(2.2, -1.9), 19.31)
  close(at(4, -13), 22.32)
  close(at(6, -23), 19.45)
  close(at(6, -29), 11.94)
  close(at(12, -12), 15.19)
  close(at(18, -12), 13.63)
  close(at(12, -.2), 15.3)
  close(at(4, -.2), 20.6)
  close(at(11.27, 1.5), 3.74)
  assert.ok(vertex(13.15,.18,.13,9.375))
  assert.ok(vertex(18.8,.18,.13,9.375))
  assert.ok(vertex(16.02,5.32,-1.54,9.375))
  assert.ok(vertex(3.96,7.98,.17))
})

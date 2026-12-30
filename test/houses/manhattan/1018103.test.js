import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Batch } from '../../../src/tiles.js'
import { drawStudy } from '../../../src/study.js'
import { indexSurface } from '../../../src/surfaces.js'
import { TILE } from '../../../src/geo.js'
import spec from '../../../surveys/1018103.json' with { type: 'json' }

test('68 Lexington: two roof levels and five canted bays on the recessed front', () => {
  const batch = new Batch()
  drawStudy(batch, spec)
  const { position, index, detail } = batch.pack()
  assert.ok(index.length / 3 < 12000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  const unit = TILE / 4096
  function frame(a, b) {
    const dx = b[0] - a[0], dz = b[1] - a[1], span = Math.hypot(dx, dz)
    const local = position.slice()
    for (let i = 0; i < position.length; i += 3) {
      const x = position[i] - a[0] * unit, z = position[i+2] - a[1] * unit
      local.set([(dx*x+dz*z)/span, position[i+1]+0.68, (dx*z-dz*x)/span], i)
    }
    return { local, mid: span*unit/2 }
  }
  const { ring } = spec
  const at = indexSurface(frame(ring[0], ring[5]).local, index)
  assert.ok(Math.abs(at(5,-17) - 27.25) < 0.003)
  assert.ok(Math.abs(at(20,-18) - 29.27) < 0.003)
  assert.ok(Math.abs(at(22,-5) - 27.25) < 0.003)
  const { local, mid } = frame(ring[2], ring[3])
  function has(x, y, z, glazed = false) {
    for (let i = 0; i < local.length; i += 3) {
      if (glazed && detail[i+2] < 9.125) continue
      if (Math.hypot(local[i]-x, local[i+1]-y, local[i+2]-z) < 0.003) return true
    }
    return false
  }
  for (let i = -2; i <= 2; i++) {
    assert.ok(has(mid + 7.1*i + 0.55, 13.28, 1.08))
    assert.ok(has(mid + 7.1*i - 0.55*0.4*1.045, 9.79, 1.08*1.045, true))
  }
  assert.ok(has(mid-3.55+1.34, 25.83, 0.098, true))
  assert.ok(has(mid, 8.43, 0.55))
})

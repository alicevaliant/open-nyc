import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Batch } from '../../../src/tiles.js'
import { drawStudy } from '../../../src/study.js'
import { TILE } from '../../../src/geo.js'
import { indexSurface } from '../../../src/surfaces.js'
import spec from '../../../surveys/1001363.json' with { type: 'json' }

test('Peck Slip: four ribbon tiers, recessed entry, braced frame, Pearl tower and roof well', () => {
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
  // At the first two lights the pale head stops at one quarter; the next
  // pair is covered three quarters. A dark run follows the near cluster.
  const pitch = (Math.hypot(b[0] - a[0], b[1] - a[1])*unit - 0.8 - 4.55) / 47
  const seam = i => 4.55 + pitch*i
  assert.ok(vertex(seam(0), 5.225, -0.184, 9.375))
  assert.ok(vertex(seam(2), 4.055, -0.184, 9.375))
  assert.ok(vertex(seam(15), 5.81, -0.21, 9.375))
  assert.ok(!vertex(seam(15), 5.81, -0.184, 9.375))
  for (const x of [seam(1) - 0.055, seam(1) + 0.055]) {
    assert.ok(vertex(x, 3.47, -0.21, 0))
    assert.ok(vertex(x, 3.47, -0.045, 0))
  }
  close(at(14, -4), 17.47)
  close(at(46.5, -18), 7.83)
  close(at(3, -12), 24.66)
  close(at(31, 1.3), 3.09)
  assert.ok(vertex(2.45, 22.61, -0.953))
  assert.ok(vertex(28.24, 2.37, -1, 9.375))
  for (const y of [3.47, 6.92, 10.36, 13.72]) {
    assert.ok(vertex(1.32, y, -0.21, 9.375))
    assert.ok(vertex(4.55, y, -0.21, 9.375))
  }
})

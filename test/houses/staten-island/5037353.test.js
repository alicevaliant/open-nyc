import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Batch } from '../../../src/tiles.js'
import { drawStudy } from '../../../src/study.js'
import { TILE } from '../../../src/geo.js'
import { indexSurface } from '../../../src/surfaces.js'
import spec from '../../../surveys/5037353.json' with { type: 'json' }

test('St. Andrew: stepped gables and projecting porch below the tower, two oculi and a tall center light', () => {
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
    local.set([u*x + v*z, position[i+1] + 1.78, u*z - v*x], i)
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
  close(at(11,-5.898), 11.69)
  close(at(4,-19.21), 8.482)
  close(at(11.03,-17), 7.3)
  close(at(15.18,1), 6.13)
  close(at(-2.22,-0.51), 25.24)
  assert.ok(vertex(3.2,4.79,0.08,9.375))
  assert.ok(vertex(8.62,4.37,0.095,9.375))
  const [a0, b0] = spec.ring.slice(5,7)
  const phi = Math.atan2(b0[1]-a0[1], b0[0]-a0[0]) - theta
  const dx = (a0[0]-a[0])*unit, dz = (a0[1]-a[1])*unit
  function east(x,h,d) {
    assert.ok(vertex(dx*u+dz*v+x*Math.cos(phi)-d*Math.sin(phi), h,
      dz*u-dx*v+x*Math.sin(phi)+d*Math.cos(phi), 9.375))
  }
  east(6.02,8.575,0.08)
  east(6.02,6.04,0.095)
  east(4.06,4.49,0.095)
  east(7.78,4.49,0.095)
})

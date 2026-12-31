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
  const facade = local.slice(), underside = local.slice()
  for (let i = 0; i < local.length; i += 3) {
    const x = position[i] - a[0]*unit, z = position[i+2] - a[1]*unit
    const along = u*x + v*z, height = position[i+1] + .68, out = u*z - v*x
    local.set([along, height, out], i)
    facade.set([along, out, height], i)
    underside.set([along, -height, out], i)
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

  // The fourth post is pierced. Sight through it to the loggia wall,
  // then up to the crossing bars and across the edge of the central stay.
  const front = indexSurface(facade, index)
  close(front(14.09,8.56), -1.72)
  close(front(14.09,8.76), .12)
  close(front(14.62,5.8), 1.56)
  close(front(14.64,5.8), -1.72)

  // From below, a rib, clear soffit, then a lamp. Only the light faces emit.
  const up = indexSurface(underside, index)
  close(-up(7.67,.37), 3.1)
  close(-up(7.72,.37), 3.23)
  close(-up(7.82,.37), 3.16)
  assert.ok(vertex(7.585,3.29,3.32,9))
  assert.ok(vertex(7.73,3.16,.28,9))
  assert.equal(index.filter(i => detail[3*i+2] === 9).length, (49 + 4*48)*6)
})

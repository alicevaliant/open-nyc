import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Batch } from '../../../src/tiles.js'
import { drawStudy } from '../../../src/study.js'
import { TILE } from '../../../src/geo.js'
import { indexSurface } from '../../../src/surfaces.js'
import spec from '../../../surveys/1019118.json' with { type: 'json' }

test('108 East 38th Street: separated roof levels beneath a screened crown and grouped sash', () => {
  const mesh = new Batch()
  drawStudy(mesh, spec)
  const { position, detail, index } = mesh.pack()
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  const [[x,z],[a,b]] = spec.ring
  const angle = Math.atan2(b - z, a - x), u = Math.cos(angle), v = Math.sin(angle)
  const glass = []
  for (let i = 0; i < position.length; i += 3) {
    const dx = position[i] - x * TILE / 4096, dz = position[i+2] - z * TILE / 4096
    const p = [dx*u + dz*v, position[i+1] + 0.68, dz*u - dx*v]
    position.set(p, i)
    if (detail[i+2] > 9.125) glass.push(p)
  }
  const surface = indexSurface(position, index)
  const check = (x, z, h) => assert.ok(Math.abs(surface(x,z) - h) < 0.04, `${x}, ${z}: ${surface(x,z)}`)
  check(2.6, -1.2, 26.79)
  check(15.4, -1.2, 35.76)
  check(23, -5.4, 45.37)
  check(1.6, -12, 3.52)
  check(14, -7, 72.08)
  check(14, -10, 87.03)
  check(18, -24.6, 26.8)
  check(13, 1.52, 3.47)
  assert.equal(surface(13, 1.95, -2), -2)
  const sills = x => glass.filter(([a,y,z]) => Math.abs(a-x)<0.01 && y>4 && z>0).length
  assert.equal(sills(10.26 - 0.53 + 0.075), 22)
  assert.equal(sills(21.22 - 1.01 + 0.075), 16)
  assert.ok(glass.some(([x,y]) => x > 18.9 && y > 70))
})

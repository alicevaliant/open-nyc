import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Batch } from '../../../src/tiles.js'
import { drawStudy } from '../../../src/study.js'
import { TILE } from '../../../src/geo.js'
import { indexSurface } from '../../../src/surfaces.js'
import spec from '../../../surveys/4210048.json' with { type: 'json' }

test('88-40 164th Street: door lights below a pitched portico and distinct rear roof levels', () => {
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
  check(14, -10, 13.17)
  check(1, -18, 16.61)
  check(48, -10, 17.13)
  check(22.54, 2, 15.1)
  check(17.54, 2, 13.08)
  check(22.54, 2.94, 0.21)
  assert.equal(surface(22.54, 3.4, -2), -2)
  for (const x of [19.21, 22.54, 25.87]) {
    const above = glass.filter(([a,y]) => Math.abs(a-x) < 1 && y > 3.5)
    assert.equal(above.length, 4)
    assert.ok(above.some(([a,y]) => Math.abs(y-5.04) < 0.01))
  }
})

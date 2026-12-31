import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Batch } from '../../../src/tiles.js'
import { drawStudy, studiesFor } from '../../../src/study.js'
import { loadHouseFixture, meshProbe, outwardPoints, packMatchedRing } from '../../../support/house-mesh.js'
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

test('88-40 164th Street: inset entrance bays and forked lights beside the portico', () => {
  const { feature, match } = loadHouseFixture(spec, studiesFor)
  const { position, index, detail } = packMatchedRing(match, feature, spec.bin)
  const probe = meshProbe(outwardPoints(position, spec.ring), index, detail)
  // Start behind the column line; look squarely into the stonework.
  const hit = (x, y) => probe([x, y, 1], [0, 0, -1])
  for (const x of [19.21, 22.54, 25.87]) {
    const door = hit(x + 0.39, 1.65), light = hit(x + 0.21, 4.4)
    assert.ok(door.kind > 9.125 && light.kind > 9.125)
    assert.ok(hit(x + 0.86, 1.65).z - door.z > 0.12)
    assert.ok(hit(x + 1.1, 4.4).z - light.z > 0.09)
    assert.ok(hit(x, 5.58).z - hit(x + 0.4, 5.58).z > 0.14)
    assert.ok(hit(x + 1.1, 6.4).z - hit(x, 6.4).z > 0.06)
  }
  for (const x of [15.69, 29.39]) {
    // Four tall rows, a broad meeting rail, then three rows to the forks.
    for (const y of [1.84, 2.24, 2.65, 3.06, 3.47, 3.9, 4.32]) {
      for (const offset of [-0.66, -0.33, 0, 0.33, 0.66]) assert.ok(hit(x + offset, y).kind > 9.125)
    }
    assert.ok(hit(x, 3.26).z > hit(x, 2.85).z)
    assert.ok(hit(x, 4.8).kind > 9.125) // no radial spoke
    assert.equal(hit(x, 5.04).kind, 0) // first crossing
    assert.ok(hit(x, 5.16).kind > 9.125)
  }
})

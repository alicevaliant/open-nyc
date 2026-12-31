import { test } from 'node:test'
import assert from 'node:assert/strict'
import { meshProbe, outwardPoints } from '../../../support/house-mesh.js'
import { TILE } from '../../../src/geo.js'
import { indexSurface } from '../../../src/surfaces.js'
import { drawStudy } from '../../../src/study.js'
import { Batch } from '../../../src/tiles.js'
import spec from '../../../surveys/3134492.json' with { type: 'json' }

test('Magen David: shouldered gable, separate hall cone, low hip and paired four-light arcades', () => {
  const batch = new Batch()
  drawStudy(batch, spec)
  const { position, index, detail } = batch.pack()
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length > 0 && index.length <= 36000)
  const [a, b] = spec.ring
  const dx = b[0] - a[0], dz = b[1] - a[1], length = Math.hypot(dx, dz)
  const local = position.slice(), glass = []
  for (let i = 0; i < position.length; i += 3) {
    const x = position[i] - a[0] * TILE / 4096, z = position[i+2] - a[1] * TILE / 4096
    const u = (dx * x + dz * z) / length, d = (dz * x - dx * z) / length
    const h = position[i+1] + 0.68
    local.set([u, h, d], i)
    if (detail[i+2] > 9.125) glass.push([u, h, d])
  }
  const at = indexSurface(local, index)
  const check = (x, d, h) => assert.ok(Math.abs(at(x, d) - h) < 0.04, `${x},${d}: ${at(x, d)} vs ${h}`)
  check(6.56, 2.6, 12.89)
  check(1.4, 2, 9.78)
  check(6.62, 12.79, 12.76)
  check(2.4, 11.2, 9.06)
  check(6.75, 24, 7.13)
  check(6.29, 0.17, 14.29)
  check(6.6, -1.5, 0.85)
  check(6.6, -3.3, 0.15)
  assert.equal(at(6.6, -4, -2), -2)
  const arcades = glass.filter(([,h,d]) => h > 7.3 && h < 7.32 && d < 0)
  assert.equal(arcades.length, 16)
  for (const x of [2.27, 10.86]) {
    assert.equal(arcades.filter(([u]) => Math.abs(x-u) < 1.3).length, 8)
  }
})

test('Magen David: recessed lower arches and four transom lights behind the stone portal', () => {
  const batch = new Batch()
  drawStudy(batch, spec)
  const { position, index, detail } = batch.pack()
  const probe = meshProbe(outwardPoints(position, spec.ring), index, detail)
  const hit = (x, y) => probe([x, y, 1], [0, 0, -1])
  for (const x of [2.27, 10.86]) {
    const arch = hit(x, 3.67)
    assert.ok(arch.kind > 9.125 && arch.z < -0.15)
    assert.ok(hit(x, 3.88).z > 0)
    assert.ok(hit(x, 1.92).z > 0.1)
  }
  for (const x of [6.133, 6.987]) {
    assert.ok(hit(x, 1.68).z < -0.14, 'door leaf')
    assert.ok(hit(x, 4.12).kind < 9, 'divider')
    for (const u of [x - 0.17, x + 0.17]) {
      const pane = hit(u + 0.07, 4.12)
      assert.ok(pane.kind > 9.125 && pane.z < -0.12)
    }
  }
  assert.ok(hit(5.47, 2).z > 0.3 && hit(7.65, 2).z > 0.3)
  assert.ok(hit(6.56, 5.61).z > hit(6.56, 5.32).z + 0.1)
})

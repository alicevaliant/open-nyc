import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseTile } from '../../../support/house-mesh.js'
import { Batch, features } from '../../../src/tiles.js'
import { wallStyle } from '../../../src/facades.js'
import { TILE } from '../../../src/geo.js'
import { studiesFor } from '../../../src/study.js'
import { indexSurface } from '../../../src/surfaces.js'
import spec from '../../../surveys/1008847.json' with { type: 'json' }

function parkMesh() {
  const tile = loadHouseTile('4824-6158')
  const f = [...features(tile.building)].find((item) => item.id === spec.feature)
  const select = studiesFor('4824,6158')
  const rings = f.loadGeometry().filter((r) => select(f, [r], spec.bin))
  assert.equal(rings.length, 1)
  assert.equal(select(f, rings, spec.bin + 1), undefined)
  const mesh = new Batch()
  select(f, rings, spec.bin)(mesh)
  const { position, index, detail } = mesh.pack()
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 3 * 12000)
  const [ax, az] = spec.ring[0], [bx, bz] = spec.ring[1]
  const span = Math.hypot(bx - ax, bz - az)
  const u = (bx - ax) / span, v = (bz - az) / span
  const panes = []
  for (let i = 0; i < position.length; i += 3) {
    const dx = position[i] - ax * TILE / 4096, dz = position[i + 2] - az * TILE / 4096
    const x = u * dx + v * dz, z = u * dz - v * dx, h = position[i + 1] + 0.68
    position.set([x, h, z], i)
    if (detail[i + 2] > 9.125) panes.push([x, h, z])
  }
  return { position, index, detail, panes }
}

test('1 Fifth Avenue: two recessed terraces and four glazed crown rows facing the park', () => {
  const { position, index, detail, panes } = parkMesh()
  const top = indexSurface(position, index)
  const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 0.05, `${actual} vs ${expected}`)
  near(top(13, -18), 106.72)
  near(top(10, -9.3), 82.24)
  near(top(22, -9.3), 67.03)
  near(top(13, -5), 58.03)
  near(top(12.97, -13.58), 98.54)
  assert.equal(top(13, 2, -2), -2)
  // The mixed-use Fifth Avenue bays continue to use the ordinary wall plan.
  assert.ok(detail.some((n, i) => i % 3 === 2 && n > 1 && n < 2 && wallStyle(n).style === 'shop'))
  for (let i = 0; i < 4; i++) {
    for (const center of [8.51, 12.01, 13.64, 17.16]) {
      const corners = panes.filter(([x, h, z]) => Math.abs(x - center) < 0.58 &&
        Math.abs(h - (70.37 + i * 3.065)) < 0.01 && z > -7.6)
      assert.equal(corners.length, 2)
    }
  }
})

test('1 Fifth Avenue: lined bays continue to the shoulder and reappear beyond the notch', () => {
  const { position, index, panes } = parkMesh()
  const heads = panes.filter(([, h]) => h > 68 && h < 69)
  assert.equal(heads.filter(([, , z]) => z > -7.6).length, 4 * 4)
  for (const corner of [heads.filter(([x]) => x < 6.2), heads.filter(([x]) => x > 19.6)]) {
    assert.equal(corner.length, 4)
    assert.equal(corner.filter(([, , z]) => Math.abs(z + 8) < 0.05).length, 2)
    assert.equal(corner.filter(([, , z]) => Math.abs(z + 8.77) < 0.05).length, 2)
  }
  const rear = panes.filter(([x, , z]) => x > 18 && z < -23)
  assert.equal(rear.filter(([, h]) => h < 83.32).length, 2 * 4)
  assert.equal(rear.filter(([, h]) => h > 83.32).length, 4)

  // Probe from the park instead of above: the glass sits behind both the
  // light masonry at the edge and the darker strip between the windows.
  for (let i = 0; i < position.length; i += 3) {
    const y = position[i + 1]
    position[i + 1] = position[i + 2]
    position[i + 2] = y
  }
  const front = indexSurface(position, index)
  const glass = front(17.16, 71)
  assert.ok(glass > -7.6)
  assert.ok(front(17.84, 71) - glass > 0.12)
  assert.ok(front(17.16, 72.8) - glass > 0.12)
})

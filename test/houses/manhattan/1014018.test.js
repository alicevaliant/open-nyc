import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseFeature, assertTriangleAreas, depthHit } from '../../../support/house-mesh.js'
import { Vector3 } from 'three'
import { Batch } from '../../../src/tiles.js'
import { TILE } from '../../../src/geo.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/1014018.json' with { type: 'json' }

const feature = loadHouseFeature(spec)
const select = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry()
const matching = rings.filter((r) => select(feature, [r], spec.bin))

test('243 West 20th Street: only the exact mapped polygon and BIN are registered', () => {
  assert.equal(spec.bin, 1014018)
  assert.equal(matching.length, 1)
  assert.equal(select(feature, matching, spec.bin + 1), undefined)
  const changed = matching[0].map(({ x, y }) => ({ x, y }))
  changed[1].x++
  assert.equal(select(feature, [changed], spec.bin), undefined)
})

const batch = new Batch()
select(feature, matching, spec.bin)(batch)
const { index, position, detail } = batch.pack()
const [a, b] = spec.ring, dx = b[0] - a[0], dz = b[1] - a[1], span = Math.hypot(dx, dz)
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
  points.push(new Vector3((dx * x + dz * z) / span, position[i + 1] + 0.68, (dz * x - dx * z) / span))
}

function hit(x, y, d, down = false) {
  return depthHit(points, index, detail, [x, y, d], down ? [0, -1, 0] : [0, 0, 1])
}

function near(value, expected, epsilon = 0.006) {
  assert.ok(Math.abs(value - expected) < epsilon, `${value} vs ${expected}`)
}
const top = (x, d) => hit(x, 50, d, true)?.y

test('243 West 20th Street: finite nondegenerate packed geometry', () => {
  assert.ok(index.length <= 3 * 12000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})

test('243 West 20th: stepped roof and four elevated patches', () => {
  near(top(1, 0.1), 12.84)
  near(top(1, 4), 11.83)
  near(top(3, 2), 13.15)
  near(top(3, 5), 12.84)
  near(top(5, 5), 14.29)
  near(top(5, 9), 13.12)
  near(top(1, 17), 12.88)
  near(top(3, 18), 15.15)
  near(top(3, 20.5), 14.14)
  assert.equal(top(3, 20.7), undefined)
})

test('243 West 20th: six arched lights, five garage panes, divided entry and cornice', () => {
  for (const x of [1.22, 3.67, 6.16]) {
    for (const y of [6.6, 9.92]) {
      near(hit(x+0.073, y, -1).d, 0.17)
      near(hit(x+0.073, y, -1).kind, 9.375)
      assert.ok(hit(x+0.53, y, -1).d < 0)
    }
    for (const y of [4.36, 8.11]) near(hit(x, y, -1).d, -0.165)
  }
  for (let i = 0; i < 5; i++) near(hit(1.4 + i * 0.57, 1.9, -1).kind, 9.375)
  near(hit(4.31, 1.3, -1).d, -0.222)
  near(hit(4.77, 1.3, -1).d, 0.18)
  near(hit(3.34, 12.8, -1).d, -0.692)
})

test('243 West 20th: six lower sashes sit forward of the arched upper glass', () => {
  for (const x of [1.22, 3.67, 6.16]) {
    for (const bar of [5.63, 9.16]) {
      const lower = hit(x + 0.2, bar - 0.3, -1), upper = hit(x + 0.2, bar + 0.3, -1)
      near(lower.kind, 9.375)
      near(upper.kind, 9.375)
      near(upper.d - lower.d, 0.063)
      assert.ok(hit(x + 0.2, bar, -1).d < lower.d)
      assert.ok(hit(x + 0.5, bar - 0.3, -1).d < lower.d)
    }
  }
})

test('243 West 20th: low arch shoulders, high center and continuous garage stiles', () => {
  for (const x of [1.35, 5.85]) {
    near(hit(x, 2.84, -1).kind, 9.375)
    near(hit(x, 3.04, -1).d, 0.055)
  }
  near(hit(3.6, 3.24, -1).d, 0.24)
  near(hit(3.6, 3.35, -1).d, 0.055)
  for (let i = 0; i < 6; i++) {
    const x = 1.25 + i * 0.57
    for (const y of [1.3, 1.9]) near(hit(x, y, -1).d, 0.124)
    if (i < 5) {
      near(hit(x + 0.28, 1.3, -1).d, 0.188)
      near(hit(x + 0.28, 1.9, -1).d, 0.224)
    }
  }
})

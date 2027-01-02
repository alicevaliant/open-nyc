import { test } from 'node:test'
import assert from 'node:assert/strict'
import { assertTriangleAreas, depthHit, inwardPoints, loadHouseFeature, packHouse } from '../../../support/house-mesh.js'
import { draw } from '../../../src/houses/manhattan/1024741.js'
import spec from '../../../surveys/1024741.json' with { type: 'json' }

const { position, index, detail } = packHouse(draw, spec)
const points = inwardPoints(position, spec.ring)
const front = (x, y) => depthHit(points, index, detail, [x, y, -3], [0, 0, 1])
const top = (x, d) => depthHit(points, index, detail, [x, 40, d], [0, -1, 0])?.y
function near(value, expected) {
  assert.ok(Math.abs(value - expected) < 0.003, `${value} vs ${expected}`)
}

test('1557 Broadway: reverse the correct ground ring within the multipart map feature', () => {
  const feature = loadHouseFeature(spec)
  assert.equal(feature.extent, 4096)
  assert.equal(feature.properties.render_height, 14)
  assert.equal(feature.properties.render_min_height, 0)
  const matching = feature.loadGeometry().filter(r => {
    if (r.length !== 5) return false
    const start = r.findIndex(p => p.x === 3451 && p.y === 1199)
    return start >= 0 && spec.ring.every(([x, y], i) => {
      const p = r[(start + 4 - i) % 4]
      return x === p.x && y === p.y - 12288
    })
  })
  assert.equal(matching.length, 1)
})

test('finite triangles, skew party lines, no low projection into the sidewalk', () => {
  assert.ok(index.length < 12000 * 3)
  assertTriangleAreas(points, index, 1e-9, 'triangle')
  for (const { x, y, z: d } of points) {
    assert.ok(Number.isFinite(x + y + d))
    if (y < 3.8) assert.ok(d >= -0.116)
    if (y > 6.41 && y < 14.25) assert.ok(d >= -0.18)
    if (d > 0) {
      assert.ok(x >= 0.2681 * d - 0.002)
      assert.ok(x <= 20.09 + 0.2814 * d)
      assert.ok(d <= 25.757 - 0.2601 * x)
    }
  }
})

test('the cap stands above the roof, not at the top of the open steel', () => {
  near(top(8, 20), 13.46)
  assert.equal(top(23, 20), undefined)
  near(top(23, 18), 13.46)
  near(top(12, 5), 17.5)
  near(top(12, 13), 14.14)
  near(top(5, 10), 14.94)
  near(top(8, 0.6), 16.11)
  near(top(3, 1.54), 27.54)
  for (const x of [5.5, 10.05, 14]) near(top(x, 1.6), 35.52)
  for (const x of [3, 8.5, 11.5, 17]) assert.equal(front(x, 31), undefined)
  near(front(8, 27.46).d, 1.34)
  // Start behind the upper cabinet to probe the rail and diagonal steel.
  const behind = (x, y) => depthHit(points, index, detail, [x, y, 1.2], [0, 0, 1])
  near(behind(8, 22.38).d, 1.3)
  near(behind(7.25, 20).d, 1.39)
  near(front(6, 8.8).d, -0.15) // boarded lower strip, not historic windows
  near(front(7, 15.5).d, -0.4)
  near(front(7, 14.65).d, -0.18)
})

test('broad opening, recessed side glazing, inner curved light shelf and square post', () => {
  const mid = 20.088276 / 2
  for (const s of [-1, 1]) {
    const glass = front(mid + s * 4.7, 1.63)
    assert.equal(glass.kind, 9.375)
    near(glass.d, 1.16)
    near(front(mid + s * 1.45, 1.6).d, 4.94)
    near(front(mid + s * 3.536, 3.2).d, 1.2736)
  }
  near(front(mid, 3.2).d, 2.88)
  near(front(mid, 1.6).d, 3.29)
  const spot = depthHit(points, index, detail, [mid + 1.42, 1.6, 0.77], [0, 1, 0])
  near(spot.y, 3.555)
  assert.equal(spot.kind, 9)
  near(front(mid, 3.91).d, -0.52)
  near(front(0.54, 0.32).d, -0.114)
  near(front(0.54, 1.22).d, -0.103)
})

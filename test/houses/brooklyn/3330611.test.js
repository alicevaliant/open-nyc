import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseFeature, packHouse, inwardPoints, assertTriangleAreas, depthHit } from '../../../support/house-mesh.js'
import { studiesFor } from '../../../src/study.js'
import { draw } from '../../../src/houses/brooklyn/3330611.js'
import spec from '../../../surveys/3330611.json' with { type: 'json' }

test('only the matched building part selects the 3330611 reconstruction', () => {
  const feature = loadHouseFeature(spec)
  const study = studiesFor(spec.tile.join(','))
  const matches = feature.loadGeometry().filter((ring) => study(feature, [ring], 3330611))
  assert.equal(matches.length, 1)
  assert.equal(study(feature, matches, 3330611 + 1), undefined)
  assert.equal(study(feature, [[...matches[0]].reverse()], 3330611), undefined)
})

const { position, index, detail } = packHouse(draw, spec)
const points = inwardPoints(position, spec.ring)
function hit(x, y, d, up = false) {
  return depthHit(points, index, detail, [x, y, d], up ? [0, -1, 0] : [0, 0, 1])
}
const top = (x, d) => hit(x, 70, d, true)?.y
function near(value, expected) {
  assert.ok(Math.abs(value - expected) < 0.005, `${value} vs ${expected}`)
}

test('Sixth Street jambs, paired sash and shallow steps', () => {
  for (const x of [2.87, 26.55]) {
    near(hit(x - 0.52, 1.81, -2).d, 0.31)
    near(top(x, -0.56), 0.14)
    near(hit(x + 1.4, 2.9, -2).d, -0.105)
  }
  for (let i = 1; i <= 9; i++) {
    const x = 2.95 * i
    for (const y of [6.75, 10.4, 15.08]) {
      near(hit(x - 0.4, y, -2).d, 0.224)
      near(hit(x, y, -2).d, 0.135)
    }
    if (i >= 3 && i <= 6) near(hit(x - 0.23, 2.46, -2).d, 0.224)
  }
})

test('deep brick beds stop at the splayed heads and window reveals', () => {
  for (let i = 0; i < 8; i++) {
    const y = 1.975 + i * 0.445
    near(hit(0.8, y, -2).d, 0)
    near(hit(0.8, y + 0.15, -2).d, -0.055)
  }
  for (let i = 3; i <= 6; i++) {
    const x = 2.95 * i + 0.15
    near(hit(x + 0.8, 3.91, -2).d, -0.055)
    near(hit(x + 0.8, 4.33, -2).d, -0.075)
    near(hit(x, 4.2, -2).d, -0.075)
    near(hit(x + 1, 4.2, -2).d, 0)
  }
  for (let i = 1; i <= 9; i++) {
    const x = 2.95 * i - 0.4
    near(hit(x, 7.72, -2).d, 0.224)
    near(hit(x, 7.99, -2).d, -0.055)
  }
})

test('stone lips flare out over both portal cornices', () => {
  for (const x of [2.87, 26.55]) {
    near(hit(x, 4.8, -2).d, -0.306)
    near(hit(x, 4.965, -2).d, -0.393)
    near(hit(x, 5.1, -2).d, -0.5)
  }
})

test('inclined school roof, taller street edge, two housings and rear offsets', () => {
  near(top(14.6, 0.2), 21.43)
  near(top(15, 2), 19.324)
  near(top(14, 28), 18.856)
  near(top(2, 10), 21.69)
  near(top(26, 10.5), 21.8)
  assert.equal(top(26, 16.5), undefined)
  assert.equal(top(3, 13), undefined)
  assert.equal(top(6, -1.5), undefined)
})

test('bounded, finite mesh with no collapsed triangles', () => {
  assert.ok(index.length <= 12000 * 3)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})

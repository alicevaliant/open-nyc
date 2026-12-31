import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseFeature, inwardPoints, assertTriangleAreas, depthHit } from '../../../support/house-mesh.js'
import { Batch } from '../../../src/tiles.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/1024783.json' with { type: 'json' }

const batch = new Batch()
const feature = loadHouseFeature(spec)
const fit = studiesFor(spec.tile.join(','))
const matches = feature.loadGeometry().filter((r) => fit(feature, [r], spec.bin))
assert.equal(matches.length, 1)
fit(feature, matches, spec.bin)(batch)
const { position, index, detail } = batch.pack()
const points = inwardPoints(position, spec.ring)
function hit(x, y, d = -4, down = false) {
  return depthHit(points, index, detail, [x, y, d], down ? [0, -1, 0] : [0, 0, 1])
}
const top = (x, d) => hit(x, 35, d, true)?.y
function near(value, expected, epsilon = 0.005) {
  assert.ok(Math.abs(value - expected) < epsilon, `${value} vs ${expected}`)
}

test('1024783 uses one exact polygon and does not transfer to an edited ring', () => {
  assert.equal(spec.bin, 1024783)
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite))
  const ring = matches[0]
  ring[1].x++
  assert.equal(fit(feature, [ring], spec.bin), undefined)
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})

test('West 49th has paired door banks below the braced gallery and two right window columns', () => {
  near(top(2.7, -2.33), 4.83)
  assert.equal(top(2.69, -2.59), undefined)
  near(top(7.1, -1.52), 10.3)
  assert.equal(top(8, -4.98), undefined)
  for (const x of [22.97, 26.41]) {
    for (const y of [4.73, 7.64, 10.73]) assert.equal(hit(x, y).kind, 9.375)
  }
  for (const [l, r, count] of [[2.06, 5.07, 4], [5.98, 10.67, 6]]) {
    for (let j = 0; j < count; j++) assert.equal(hit(l + (r - l) * (j + 0.5) / count + 0.15, 1.97).kind, 9.375)
  }
})

test('Recessed sashes behind the arcade carry two box units, not four', () => {
  // Start behind the ironwork. None of the ashlar courses may cross a reveal.
  for (const x of [2.31, 4.95, 14.61, 17.12]) {
    const pane = hit(x, 9.37, -1)
    assert.equal(pane.kind, 9.375)
    near(pane.d, 0.21)
    near(hit(x, 9.17, -1).d, x === 2.31 || x === 14.61 ? -0.302 : 0.21)
  }
  for (const x of [22.97, 26.41]) {
    near(hit(x, 10.73).d, 0.21)
    near(hit(x, 10.31).d, -0.302)
    const jamb = depthHit(points, index, detail, [x, 10.73, 0.1], [1, 0, 0])
    near(jamb.distance, 0.42)
  }
})

test('The first open rail oval has a clear centre and the left arch returns to the wall', () => {
  near(hit(2.4, 5.39).d, 0)
  near(hit(2.68, 5.39).d, -1.79)
  const crown = depthHit(points, index, detail, [-1, 9.67, -0.89], [1, 0, 0])
  near(crown.distance, 1.02)
})

test('Both bronze banks are cut into the stone and bounded by jambs, not painted onto a solid base', () => {
  for (const [l, r] of [[2.06, 5.07], [5.98, 10.67]]) {
    near(hit(l - 0.045, 1.62).d, 0)
    near(hit(l + 0.16, 0.34).d, 0.196)
    near(hit(l + 0.16, 1.97).d, 0.17)
    near(hit(l + 0.16, 1.03).d, 0.106)
    near(hit(r - 0.15, 2.35).d, 0.19)
    for (const [x, sign] of [[l, -1], [r, 1]]) {
      const jamb = depthHit(points, index, detail, [x - sign * 0.1, 1.47, 0.08], [sign, 0, 0])
      near(jamb.distance, 0.1)
    }
  }
})

test('Lights follow the two canopy edges and turn under the soffit, clear of the streetlamp', () => {
  for (const y of [3.36, 4.75]) {
    const edge = hit(1.14, y)
    assert.equal(edge.kind, 9)
    near(edge.d, -2.375)
    assert.equal(hit(1.21, y).kind, 0)
    const side = depthHit(points, index, detail, [0, y, -0.1], [1, 0, 0])
    near(side.distance, 1.055)
    assert.equal(side.kind, 9)
  }
  for (const d of [-0.32, -1.94]) {
    const under = depthHit(points, index, detail, [1.28, 1.65, d], [0, 1, 0])
    near(under.y, 3.043)
    assert.equal(under.kind, 9)
  }
  near(hit(1.28, 4.09).d, -2.28)
  assert.equal(top(2.69, -2.4), undefined)
})

test('Both crowns have an underside behind the leading edge of the arch', () => {
  for (const [x, d] of [[2.4, -1.84], [0.09, -0.89]]) {
    const crown = depthHit(points, index, detail, [x, 8.7, d], [0, 1, 0])
    near(crown.y, 9.633)
  }
})

test('The sloping hall roof runs into the taller street-right enclosure', () => {
  near(top(16, 15.307), 15.794)
  near(top(16, 9.82), 15.099, 0.01)
  near(top(22, 8), 19.52)
  near(top(24, 16), 22.07)
  near(top(10, 2), 15.1)
})

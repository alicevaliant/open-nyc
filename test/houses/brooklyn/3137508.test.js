import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseFeature, packHouse, inwardPoints, depthHit } from '../../../support/house-mesh.js'
import { studiesFor } from '../../../src/study.js'
import { draw } from '../../../src/houses/brooklyn/3137508.js'
import spec from '../../../surveys/3137508.json' with { type: 'json' }

test('only the matched building part selects the 3137508 reconstruction', () => {
  const feature = loadHouseFeature(spec)
  const study = studiesFor(spec.tile.join(','))
  const matches = feature.loadGeometry().filter((ring) => study(feature, [ring], 3137508))
  assert.equal(matches.length, 1)
  assert.equal(study(feature, matches, 3137508 + 1), undefined)
  assert.equal(study(feature, [[...matches[0]].reverse()], 3137508), undefined)
})

const { position, index, detail } = packHouse(draw, spec)
const points = inwardPoints(position, spec.ring)
function hit(x, y, d, up = false) {
  return depthHit(points, index, detail, [x, y, d], up ? [0, -1, 0] : [0, 0, 1])
}
const top = (x, d) => hit(x, 30, d, true)?.y
function near(value, expected) {
  assert.ok(Math.abs(value - expected) < 0.005, `${value} vs ${expected}`)
}

test('15th Avenue: deeply stepped fanlight above paired arches and panelled doors', () => {
  const c = 12.42
  for (const x of [c - 1.96, c, c + 1.96]) {
    for (const s of [-1, 1]) {
      near(hit(x + 0.41*s, 3.43, -5).d, 1.155)
      near(hit(x + 0.418*s, 7.62, -5).d, 0.88)
    }
  }
  const light = hit(c, 10.48, -5)
  assert.equal(light.kind, 9.375)
  near(light.d, 0.69)
  assert.ok(hit(c, 14.28, -5).d < -0.13)
  near(top(c + 0.5, -3.1), 1.61 * 3 / 11)
  near(top(c + 0.5, -0.42), 1.958)
  assert.equal(top(c, -4), undefined)
})

test('the stepped center hood and three stone drops stand proud of their backing', () => {
  for (const x of [12.42 - 1.96, 12.42, 12.42 + 1.96]) {
    near(hit(x + 0.39, 8.12, -5).d, 0.92)
    near(hit(x + 0.02, 8.12, -5).d, 0.667)
    near(hit(x + 0.15, 8.45, -5).d, 0.64)
  }
  for (const x of [12.42 - 0.48, 12.42 + 0.48]) {
    near(hit(x, 5.65, -5).d, 0.635)
    near(hit(x, 5.75, -5).d, 0.54)
    near(hit(x, 5.8, -5).d, 0.49)
  }
})

test('eight offset radial cames and a chevron sill frame the fanlight', () => {
  const spoke = a => hit(12.42 + 0.94 * Math.sin(a), 10.46 + 0.94 * Math.cos(a), -5)
  for (let i = 0; i < 8; i++) {
    near(spoke((i + 0.5) * Math.PI / 4).d, 0.616)
    assert.equal(spoke(i * Math.PI / 4).kind, 9.375)
  }
  for (let i = 0; i < 24; i++) {
    const left = 9.78 + i * 0.22
    near(hit(left + 0.055, 9.11, -5).d, 0.44)
    near(hit(left + 0.11, 9.11, -5).d, 0.5)
  }
})

test('projecting courses stop short of each divided flanking transom', () => {
  for (const x of [4.99, 19.85]) {
    near(hit(x - 1.27, 3.31, -5).d, -0.31)
    near(hit(x + 1.27, 3.31, -5).d, -0.31)
    near(hit(x, 4.32, -5).d, -0.152)
    near(hit(x + 0.103, 4.32, -5).d, -0.12)
  }
})

test('an intersecting cross vault and sphere rise above the corner flats', () => {
  assert.ok(position.every(Number.isFinite) && index.length <= 36000)
  near(top(12.58, 17.48), 25.08)
  near(top(12.46, 2.8), 18.8)
  near(top(12.46, 31), 18.8)
  near(top(1, 17.48), 18.8)
  near(top(3, 4), 15)
  near(top(12.42, 0.03), 19.18)
  assert.ok(top(20.4, 17.48) > 22)
  assert.equal(top(4, 32), undefined)
})

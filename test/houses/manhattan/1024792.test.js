import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseFixture, packMatchedRing, rotatedPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/1024792.json' with { type: 'json' }

const { match, feature } = loadHouseFixture(spec, studiesFor)
const { position, index, detail } = packMatchedRing(match, feature, 1024792)
const points = rotatedPoints(position, spec.ring)

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 65, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('1024792 exact production ring: packed triangle budget and valid geometry', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-9)
})

test('219 West 49th Street: check eleven recesses against oblique window marks', () => {
  const { projection, openings } = spec.fit
  const marks = spec.sources[0].marksPx.sashes
  let i = 0
  for (const [sill, head, axes] of openings) {
    for (const x of axes) {
      const [, u, t, b] = marks[i++]
      const point = front(x, sill + 0.39)
      near(point.z, -0.19)
      for (const [y, v] of [[head, t], [sill, b]]) {
        if (y === head) near(front(x, y + 0.03).z, 0)
        else near(front(x, y - 0.03).z, 0.07)
        const [a, c, w] = projection.map(([p, q, r]) => p * point.x + q * y + r)
        assert.ok(Math.hypot(a / w - u, c / w - v) < 4)
      }
    }
  }
  assert.equal(i, 11)
})

test('219 West 49th Street: upper steps, low centre, diagonal rise and corner', () => {
  for (const [x, d, h] of [[8, 4, 18.86], [16, 4, 20.7], [21, 4, 22.15], [17, 16, 15.75],
    [2, 16, 19.67], [4, 21, 22.76], [15, -3, 4.41]]) near(top(x, d).y, h)
  const curve = front(22.1, 10)
  assert.ok(curve.z < -1 && curve.z > -1.2)
  near(front(12, 4.05, 7).z, 4.61)
})

test('219 West 49th Street: five raised segmental heads and two closed eaves', () => {
  // A ray up through the relief must meet the arch itself, not the eaves above it.
  for (const [x, y] of [[3.095, 17.9], [5.16, 17.714], [7.32, 17.875], [9.45, 17.714], [11.62, 17.915]]) {
    near(probe([x, 17.45, 0.017], [0, 1, 0]).y, y)
    near(front(x, y + 0.05).z, 0.036)
    near(front(x, y + 0.155).z, 0)
  }
  near(probe([14, 18.96, 0.25], [-1, 0, 0]).x, 13.55)
  near(probe([13, 20.8, 0.25], [1, 0, 0]).x, 13.55)
  near(probe([21, 20.8, 0.25], [-1, 0, 0]).x, 19.6)
})

test('219 West 49th Street: the projecting courses bridge every joint in the rounded end', () => {
  for (const joint of [1.28, 2.72, 3.28, 4.72, 5.28, 6.72]) {
    const angle = joint * Math.PI / 16, x = Math.sin(angle), z = Math.cos(angle)
    for (const [y, radius] of [[14.2, 3.78], [15.65, 3.73], [15.8, 3.79], [16.91, 3.69],
      [18.21, 3.72], [20.5, 3.71], [21.3, 3.68], [22.09, 3.72]]) {
      const hit = probe([19.6 + 6 * x, y, -3.6 + 6 * z], [-x, 0, -z])
      near(Math.hypot(hit.x - 19.6, hit.z + 3.6), radius)
    }
  }
})

test('219 West 49th Street: lamps on the edge, return and soffit, not on the doors or masonry', () => {
  assert.equal(front(4.23, 3.5, 6).kind, 9)
  assert.equal(probe([23.6, 3.5, -2.72], [-1, 0, 0]).kind, 9)
  for (const z of [1.1, 2.68, 4.08]) {
    const light = probe([10.03, 1.6, z], [0, 1, 0])
    near(light.y, 3.41)
    assert.equal(light.kind, 9)
  }
  assert.equal(front(4.37, 1.8).kind, 9.25)
  for (const y of [5.42, 5.82]) assert.equal(front(1.04, y).kind, 0.125)
})

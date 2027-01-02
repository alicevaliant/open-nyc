import assert from 'node:assert/strict'
import test from 'node:test'
import { assertTriangleAreas, meshProbe, outwardPoints, packHouse } from '../../../support/house-mesh.js'
import { draw } from '../../../src/houses/manhattan/1022660.js'
import spec from '../../../surveys/1022660.json' with { type: 'json' }

const { position, index, detail } = packHouse(draw, spec)
const a = [3546, -10982], b = [3595, -10956], rear = [3559, -11006]
const points = outwardPoints(position, [a, b])
const hit = meshProbe(points, index, detail)
const at = (x, y) => hit([x, y, 2], [0, 0, -1])
const above = (x, depth) => hit([x, 40, -depth], [0, -1, 0]).y
const near = (got, want) => assert.ok(Math.abs(got - want) < 0.012, `${got} vs ${want}`)

// Independent picks on the 1,500 px TPG view; not the fitted model axes.
const fromPixel = x => 1.06 + (x - 298) * 24.046 / 997

test('46th: five shouldered openings, only the easternmost recessed to grade', () => {
  for (const px of [407, 602, 795, 989, 1183]) {
    const x = fromPixel(px)
    near(at(x, 1.36).z, px === 1183 ? -0.64 : -0.13)
    near(at(x, 0.2).z, px === 1183 ? -0.53 : 0.045)
    near(at(x, 5.42).z, -0.18)
    near(at(x + 1.7, 5.42).z, 0)
    near(at(x, 5.86).z, 0)
    near(at(x, 7.35).z, 0.34)
    near(at(x, 8.05).z, 0.27)
    near(at(x, 10.09).z, -0.18)
    near(at(x + 0.62, 12.5).z, -0.23)
    near(at(x + 0.98, 12.5).z, 0)
  }
})

test('46th: four carved silhouettes stand in deep recesses above raised roundels', () => {
  for (const px of [504, 698, 891, 1085]) {
    const x = fromPixel(px)
    near(at(x, 6.27).z, 0.095)
    near(at(x, 7.45).z, 0.235)
    near(at(x + 0.31, 8.05).z, -0.48)
    assert.ok(at(x, 8.05).z > -0.05)
    near(at(x, 9.39).z, -0.48)
    near(at(x, 9.7).z, 0)
  }
})

test('Broadway: curved glazing below the backing, not a square corner or a flat chamfer', () => {
  for (const y of [1.45, 4.5]) {
    const left = at(0.12, y), middle = at(0.5, y), right = at(0.88, y)
    assert.ok(middle.kind > 9 && middle.z > (left.z + right.z) / 2 + 0.1)
    near(middle.z, -0.166)
  }
  const side = meshProbe(outwardPoints(position, [rear, a]), index, detail)
  near(side([5, 9, 0.26], [0, 0, -1]).z, 0.22)
  near(side([5, 1.8, 2], [0, 0, -1]).z, 0)
})

test('low roof, separate raised patches and open truss above the cornice', () => {
  near(above(4, 1.7), 14.145)
  near(above(13, 3), 16.675)
  near(above(13, 7), 18.035)
  near(above(1.3, 4), 17.67)
  near(above(2.4, 4), 17.1)
  assert.equal(at(7, 19), undefined)
  near(at(7, 22.1).z, -1.02)
  near(above(0.3, 6.02), 37.08)
})

test('fit stays off the pedestrian path and inside the two shared tower edges', () => {
  assert.ok(index.length / 3 < 12000)
  assertTriangleAreas(points, index, 1e-6, 'Miller triangle')
  for (const p of points) {
    if (p.y < 2.4) assert.ok(p.z < 0.12 && p.x > -0.06)
    assert.ok(p.z > -12.36 + 0.02455 * p.x)
    assert.ok(p.x < 25.11 + 0.00695 * p.z)
  }
})

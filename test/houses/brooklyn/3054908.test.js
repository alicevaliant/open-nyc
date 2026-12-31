import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseFeature, packHouse, assertTriangleAreas, depthHit } from '../../../support/house-mesh.js'
import { Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { studiesFor } from '../../../src/study.js'
import { draw } from '../../../src/houses/brooklyn/3054908.js'
import spec from '../../../surveys/3054908.json' with { type: 'json' }

test('only the matched building part selects the 3054908 reconstruction', () => {
  const feature = loadHouseFeature(spec)
  const study = studiesFor(spec.tile.join(','))
  const matches = feature.loadGeometry().filter((ring) => study(feature, [ring], 3054908))
  assert.equal(matches.length, 1)
  assert.equal(study(feature, matches, 3054908 + 1), undefined)
  assert.equal(study(feature, [[...matches[0]].reverse()], 3054908), undefined)
})

const { position, index, detail } = packHouse(draw, spec)
const [[x0, z0]] = spec.ring, n = Math.hypot(10, 63)
const u = -10 / n, v = -63 / n, points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - x0 * TILE / 4096, z = position[i + 2] - z0 * TILE / 4096
  points.push(new Vector3(u * x + v * z, position[i + 1] + 0.68, v * x - u * z))
}
function hit(x, y, d, up = false) {
  return depthHit(points, index, detail, [x, y, d], up ? [0, -1, 0] : [0, 0, 1])
}
const top = (x, d) => hit(x, 70, d, true)?.y
function near(value, expected) {
  assert.ok(Math.abs(value - expected) < 0.005, `${value} vs ${expected}`)
}

test('measured nave and low east ridge, offset tower and turret', () => {
  near(top(3.36,15),14.67)
  near(top(3.51,4),12.68)
  near(top(-5.53,3.407),37)
  near(top(-3.34,-0.6),13.27)
  near(top(8.04,23),9.12)
  assert.equal(top(2,-2),undefined)
  assert.equal(hit(3.54,5,-1).kind,9.375)
  near(hit(-5.53,10,-1).d,0.767)
})

test('three east lights separated by stone rising to three pointed heads', () => {
  const third = 1.54/3
  for (const i of [-2,0,2]) {
    const x = 3.54+i*third
    assert.equal(hit(x,5,-1).kind,9.375)
    assert.equal(hit(x,7.73,-1).kind,9.375)
    near(hit(x,7.91,-1).d,-0.25)
  }
  for (const i of [-1,1]) near(hit(3.54+i*third,5,-1).d,-0.25)
})

test('tower porch: recessed door, impost, pointed throat and south light', () => {
  near(hit(-5.03,1.6,-1).d,0.722)
  near(hit(-6.84,2.4,-1).d,0.06)
  near(hit(-5.53,3.56,-1).d,0.77)
  near(hit(-6.13,3.56,-1).d,0.18)
  const south = (d,y) => depthHit(points,index,detail,[-10,y,d],[1,0,0])
  assert.equal(south(3.39,2.6).kind,9.375)
  near(south(3.39,2.6).distance,1.91)
  near(south(4.30,2.4).distance,1.20)
})

test('hooded copper vent steps forward of the east spire facet', () => {
  near(hit(-5.53,21,-1).d,3.407-1.53)
  near(hit(-5.23,21,-1).d,3.407-1.58)
  near(hit(-5.53,22.56,-1).d,3.407-1.58)
  assert.ok(hit(-5.53,23,-1).d > 2)
})

test('bounded, finite mesh with no collapsed triangles', () => {
  assert.ok(index.length <= 12000 * 3)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})

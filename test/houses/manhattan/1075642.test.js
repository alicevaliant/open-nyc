import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseFixture, packMatchedRing, rotatedPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/1075642.json' with { type: 'json' }

const { match, feature } = loadHouseFixture(spec, studiesFor)
const { position, index, detail } = packMatchedRing(match, feature, 1075642)
const points = rotatedPoints(position, spec.ring)

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 60, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('1075642: no collapsed, nonfinite or over-budget geometry', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})

test('Islamic Cultural Center: darker paired leaves, recessed panel, stone pier and three gridded upper lights', () => {
  near(front(12, 1.2).z, 0.11)
  near(front(14, 1.2).z, 0.11)
  near(front(18, 3.4).z, 0.15)
  near(front(22, 8).z, 0.34)
  near(front(18, 5.67).z, 0.31)
  for (const x of [8.655, 14.435, 20.215]) {
    assert.equal(front(x + 1.8, 14).kind, 9.375)
    near(front(x + 1.8, 14).z, -4.474)
    near(front(x + 1.8, 15.6).z, -4.384)
  }
})

test('Islamic Cultural Center: low side projection, stepped octagon and spherical crown', () => {
  near(top(30, 14).y, 3.485)
  assert.equal(top(30, 5), undefined)
  near(top(2, 12).y, 10.96)
  near(top(6.5, 5.5).y, 17.90)
  near(top(8, 6.5).y, 18.87)
  near(top(14, 5).y, 19.83)
  const shoulder = top(19, 13.164)
  assert.ok(Math.abs(shoulder.y - 25.73) < 0.06)
  assert.ok(top(14.435, 13.164).y > 28.7)
})

function project(x, d, y) {
  const [X, out, H, phi, fx, fy, cx, cy] = spec.fit.camera
  const z = (X - x) * Math.sin(phi) + (d + out) * Math.cos(phi)
  return [cx + fx * ((x - X) * Math.cos(phi) + (d + out) * Math.sin(phi)) / z, cy - fy * (y - H) / z]
}

test('Islamic Cultural Center: plaza rake follows the bright strip beside the near skylight', () => {
  const strip = [[429,794], [444,776], [459,759], [473,742], [486,726]]
  for (const [d, [u, v]] of strip.entries()) {
    const hit = top(22.33, d)
    const [a, b] = project(hit.x, -hit.z, hit.y)
    assert.ok(Math.hypot(u - a, v - b) < 3, `rake at ${d} m`)
  }
})

test('Islamic Cultural Center: splayed panel head and divided recess beneath the lowest coping', () => {
  near(front(18, 10.67).z, 0.10)
  near(front(14, 17.05).z, -4.434)
  near(front(17.25, 17.05).z, -4.284)
  near(front(14, 17.51).z, -4.244)
})

test('Islamic Cultural Center: check the southwest roof steps, piers and glass against the corrected photograph', () => {
  const { controlsPx, marksPx } = spec.sources[0]
  const step = [[5.75,4.48,17.9], [23.12,4.48,17.9], [20.075,4.48,18.87], [17.325,4.48,19.83],
    [11.545,4.48,19.83], [8.795,4.48,18.87], [23.12,7.524,18.87], [23.12,10.274,19.83], [23.12,16.054,19.83],
    [27.4,0,11.9], [27.4,0,0], [22.8,0,11.8], [22.8,0,0]]
  const bays = [5.67, 11.09].flatMap(y => spec.fit.axes.slice(2).map(x => [x,-0.28,y]))
  const light = [[12.035,4.47,16.33], [16.835,4.47,16.33], [16.835,4.47,12.2], [12.035,4.47,12.2]]
  for (const [i,[x,d,y]] of [...step, ...bays, ...light].entries()) {
    const [u,v] = [...controlsPx, ...marksPx][i]
    const [a, b] = project(x, d, y)
    assert.ok(Math.hypot(u - a, v - b) < 6, `control ${i}`)
  }
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/manhattan/1032497.js'
import spec from '../../../surveys/1032497.json' with { type: 'json' }

const { position, detail, index } = packHouse(draw, spec)
const a = spec.ring[10], b = spec.ring[1]
const dx = b[0] - a[0], dz = b[1] - a[1], length = Math.hypot(dx, dz)
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
  points.push(new Vector3((x * dx + z * dz) / length, position[i + 1] + 0.68, (z * dx - x * dz) / length))
}
const cast = meshProbe(points, index, detail, (p, kind) => ({ h: p.y, z: p.z, kind }))
const roof = (x, d) => cast([x, 40, -d], [0, -1, 0])
// Transform local probes to the slightly skewed plane of the inset school entrance.
const [l, r] = spec.ring.slice(12, 14)
const heading = Math.atan2(r[1] - l[1], r[0] - l[0]) - Math.atan2(dz, dx)
const u = Math.cos(heading), v = Math.sin(heading)
const X = ((r[0] - a[0]) * dx + (r[1] - a[1]) * dz) * TILE / (4096 * length)
const Z = ((r[1] - a[1]) * dx - (r[0] - a[0]) * dz) * TILE / (4096 * length)
function front(x, h) {
  const t = x - 6.96
  const hit = cast([X + u * t - 2 * v, h, Z + v * t + 2 * u], [v, 0, -u])
  return { ...hit, z: (hit.z - Z - v * t) / u }
}
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('Trinity School: finite nondegenerate packed faces', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length < 36000)
  assertTriangleAreas(points, index, 1e-9, 'face')
})

test('Trinity School: two pitches, distinct low court, west roof and rear deck', () => {
  for (const [x, d, y] of [[15, 5.5, 18.83], [16, 13.4, 20.61], [13, 21.8, 18.66],
    [5, 16, 4.31], [4, 27, 13.84], [19, 27, 5.91]]) {
    near(roof(x, d).h, y)
    assert.equal(roof(x, d).kind, 5)
  }
  assert.equal(roof(4, 21), undefined)
  assert.equal(roof(15, -1), undefined)
})

test('Trinity School: arch crown, shaft pair, transom and four attic lights', () => {
  near(front(3.02, 3.89).z, -0.78)
  near(front(3.48, 4.54).z, 0.36)
  for (const x of [0.678, 1.401]) assert.ok(front(x, 2.2).z > 0.92)
  for (const y of [6.31, 10.53]) {
    near(front(3.48, y).z, 0.08)
    assert.equal(front(3.48, y).kind, 9.375)
  }
  near(front(3.48, 7.5).z, 0.27)
  for (const x of [2.47, 3.14, 3.82, 4.49]) near(front(x, 14.82).z, 0.08)
})

test('Trinity School: deep stone divisions frame a single light between pairs, then paired attic lights', () => {
  for (const y of [6.31, 10.53]) {
    for (const x of [3.064, 3.896]) near(front(x, y).z, 0.36)
    for (const x of [2.232, 4.728]) near(front(x, y).z, 0.252)
    for (const x of [1.82, 2.65, 3.48, 4.31, 5.14]) assert.equal(front(x, y).kind, 9.375)
  }
  near(front(3.48, 14.82).z, 0.36)
  for (const x of [2.805, 4.155]) near(front(x, 14.82).z, 0.252)
})

test('Trinity School: dormer ball widens above its neck and narrows at the crown', () => {
  const width = Math.hypot(r[0] - l[0], r[1] - l[1]) * TILE / 4096 - 6.96
  const x = -0.25 * width
  const neck = front(x, 17.58).z, ball = front(x, 17.69).z, cap = front(x, 17.82).z
  assert.ok(ball > neck + 0.05 && ball > cap + 0.05)
})

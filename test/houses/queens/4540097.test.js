import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseFixture, packMatchedRing, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/4540097.json' with { type: 'json' }

const { match, feature } = loadHouseFixture(spec, studiesFor)
const { position, index, detail } = packMatchedRing(match, feature, 4540097)
const [a, b] = spec.ring
const angle = Math.atan2(b[1] - a[1], b[0] - a[0])
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
  points.push(new Vector3(x, position[i + 1] + 0.9, z).applyAxisAngle(new Vector3(0, 1, 0), angle))
}

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
function project(x, y, d) {
  const [a, b, h, t, focal, u, v] = spec.fit.camera
  const w = (d - b) * Math.cos(t) - (x - a) * Math.sin(t)
  return [u + focal * ((x - a) * Math.cos(t) + (d - b) * Math.sin(t)) / w, v - focal * (y - h) / w]
}
const top = (x, d) => probe([x, 54, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('4540097 exact production ring: packed triangle budget and valid geometry', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-9)
})

test('Aquatic Center: roof follows all 25 laser sections with two separately supported mast heads', () => {
  for (const [i, h] of spec.fit.roofElevation.entries()) near(top(-104 + i * 6, 22).y, h - 2.59)
  for (const d of [14.5, 33]) near(top(-42.63, d).y, 39.54)
  near(top(-50, 49).y, 9.5)
  near(top(10, 50).y, 13.78)
  near(top(6, 2).y, 4.58)
})

test('Aquatic Center: project measured edges, mast peaks and curtain wall break into west photograph', () => {
  for (const [x, d, s, q] of [[-104, 4, 111, 231], [-42.63, 14.5, 297, 76], [-42.63, 33, 360, 94], [42.8, 3.15, 797, 117]]) {
    const [i, j] = project(x, top(x, d).y, d)
    assert.ok(Math.hypot(i - s, j - q) < 10, `${i},${j}`)
  }
  for (const [x, s, q] of [[-14, 363, 202], [-0.7, 430, 196], [17.7, 550, 183], [31.74, 673, 173]]) {
    const [i, j] = project(x, 10.62, 5.29)
    assert.ok(Math.hypot(i - s, j - q) < 4)
    near(front(x, 10.35, 12).kind, 9.375)
    assert.notEqual(front(x, 10.76, 12).kind, 9.375)
  }
  for (const [i, x] of spec.fit.mullions.entries()) {
    const hit = front(x, 8.12, 12)
    near(hit.z, -5.26)
    const [s] = project(hit.x, hit.y, -hit.z)
    assert.ok(Math.abs(s - spec.fit.mullionU[i]) < 0.3)
  }
  near(front(-41.25, 8).kind, 9.375)
  near(front(38.1, 12.88).kind, 9.375)
})

test('Aquatic Center: gallery uprights follow the visible spacing across the plan bend', () => {
  // The roof-based pinhole fit displaces the gallery. Compare the intervals
  // within the visible run, not absolute x against the full building view.
  const observed = [391, 402, 413, 423, 434, 444, 455, 466, 477, 489, 501,
    513, 526, 539, 552, 566, 580, 594, 609, 624, 639, 655]
  const projected = observed.map((_, i) => {
    const bay = i - 4
    const x = bay < 0 ? bay * 34.15 / 21 : bay * 30.2 / 18
    const z = bay < 0 ? -bay * 9.54 / 21 : 0
    const post = front(x, 2, 12)
    near(post.z, z + 0.12)
    near(front(x + 0.75, 2, 12).kind, 9.375)
    return project(post.x, post.y, -post.z)[0]
  })
  const scale = (observed.at(-1) - observed[0]) / (projected.at(-1) - projected[0])
  for (const [i, u] of projected.entries()) {
    const aligned = observed[0] + scale * (u - projected[0])
    assert.ok(Math.abs(observed[i] - aligned) < 3, `gallery post ${i}: ${aligned}`)
  }
})

test('Aquatic Center: transom, soffit and pale deck edge stand out from the lower glass', () => {
  near(front(6, 3.23).z, 0.05)
  near(front(6, 3.5).kind, 9.375)
  near(probe([6, 3.8, 0.25], [0, 1, 0]).y, 4.22)
  near(front(6, 4.38).z, 0.37)
  for (const y of [6.68, 7.64, 8.6, 9.56]) {
    near(front(6, y).z, -5.09)
    near(front(6, y + 0.4).kind, 9.375)
  }
})

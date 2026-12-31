import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseTile, packHouse, assertTriangleAreas } from '../../../support/house-mesh.js'
import { Ray, Vector3 } from 'three'
import { features } from '../../../src/tiles.js'
import { TILE } from '../../../src/geo.js'
import { studiesFor } from '../../../src/study.js'
import { draw } from '../../../src/houses/brooklyn/3058185.js'
import spec from '../../../surveys/3058185.json' with { type: 'json' }

const { position, detail, index } = packHouse(draw, spec)
const vertices = []
// From the decoded front seam, metres to street right, up and inward.
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - 3523 * TILE / 4096
  const z = position[i + 2] - 4809 * TILE / 4096
  const n = Math.hypot(-1, 36)
  vertices.push(new Vector3((36 * z - x) / n, position[i + 1] + 0.9, (36 * x + z) / n))
}

function hit(origin, direction) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...direction))
  const p = new Vector3()
  let result, nearest = Infinity
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(vertices[a], vertices[b], vertices[c], false, p)) continue
    const distance = ray.origin.distanceTo(p)
    if (distance >= nearest) continue
    nearest = distance
    result = { x: p.x, d: p.z, y: p.y, kind: detail[a * 3 + 2] }
  }
  return result
}
const top = (x, d) => hit([x, 18, d], [0, -1, 0])
const front = (x, y) => hit([x, y, -4], [0, 0, 1])
function near(value, target, eps = 0.003) {
  assert.ok(Math.abs(value - target) < eps, `${value} vs ${target}`)
}

test('the exact tile ring selects the mesh, not the rest of the shared feature', () => {
  const tile = loadHouseTile(spec.tile.join('-'))
  const study = studiesFor(spec.tile.join(','))
  let matches = 0
  for (const feature of features(tile.building)) {
    if (feature.id !== spec.feature) continue
    for (const ring of feature.loadGeometry()) {
      if (study(feature, [ring], spec.bin)) matches++
    }
  }
  assert.equal(matches, 1)
})

test('no collapsed packed triangles', () => {
  assert.ok(index.length < 8000 * 3)
  assertTriangleAreas(vertices, index, 1e-9, 'triangle')
})

test('Wunsch: independent slopes meet on a ridge skewed along the lot', () => {
  for (const d of [1, 12, 22]) {
    near(top(3.1, d).y, 11.8458 + 0.2756 * 3.1 - 0.0042 * d)
    near(top(14, d).y, 16.336 - 0.2812 * 14 + 0.0075 * d)
    const ridge = (4.4902 + 0.0117 * d) / 0.5568
    near(top(ridge, d).y, 11.8458 + 0.2756 * ridge - 0.0042 * d)
  }
})

test('deep west entrance between fluted shafts and two recessed tall windows', () => {
  for (const x of [2.55, 14]) {
    const light = front(x, 4.21)
    near(light.d, 0.16)
    assert.equal(light.kind, 9.25)
    near(front(x, 3.4).d, -0.164)
  }
  for (const x of [6.73, 9.41]) assert.ok(front(x, 6).d < 0)
  assert.ok(front(8.18, 5.51).d > 2.6)
  near(top(8.41, -5).y, -0.019)
  near(top(8.41, -3.52).y, 2.4 / 14 + 0.01)
  near(top(8.41, -1).y, 9 * 2.4 / 14 + 0.01)
  near(top(8.07, -3.54).y, 1.075, 0.018)
})

test('both west lights have ten rows in three groups below recessed triangular heads', () => {
  for (const x of [2.55, 14]) {
    for (let i = 0; i < 10; i++) {
      const y = 3.49 + 0.46 * i
      assert.equal(front(x, y + 0.23).kind, 9.25)
      if (i) near(front(x, y).d, i === 3 || i === 7 ? 0.074 : 0.116)
    }
    near(front(x, 8.88).d, -0.13)
    near(front(x, 9.07).d, -0.31)
    near(front(x + 0.6, 9.07).d, 0)
  }
})

test('short door opens off the inner return; only the tall portal faces the steps', () => {
  const cheek = (d, h) => hit([5.8, h, d], [-1, 0, 0]).x
  near(cheek(0.55, 3.9), 4.67)
  near(cheek(1.16, 3.9), 4.554)
  near(cheek(1.16, 5.58), 5.026)
  near(front(5.64, 4.1).d, 2.914)
  near(front(8.58, 5.75).d, 3.03)
  near(front(8.58, 7.63).d, 2.558)
})

test('south return has independently set back openings and solid brick piers', () => {
  const side = (d, y) => hit([18, y, d], [-1, 0, 0])
  for (const d of [5.87, 10.85, 16.12]) {
    for (const h of [1.51, 4.21, 7.87]) assert.equal(side(d + 0.36, h).kind, 9.375)
    assert.equal(side(d + 1.5, 4.21).kind, 0)
  }
})

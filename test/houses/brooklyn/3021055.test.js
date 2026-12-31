import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseTile, packHouse, assertTriangleAreas } from '../../../support/house-mesh.js'
import { Ray, Vector3 } from 'three'
import { features } from '../../../src/tiles.js'
import { TILE } from '../../../src/geo.js'
import { studiesFor } from '../../../src/study.js'
import { draw } from '../../../src/houses/brooklyn/3021055.js'
import spec from '../../../surveys/3021055.json' with { type: 'json' }

const { position, detail, index } = packHouse(draw, spec)
const vertices = []
// From the decoded front seam, metres to street right, up and inward.
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - 3598 * TILE / 4096
  const z = position[i + 2] - 10082 * TILE / 4096
  const n = Math.hypot(14, -22)
  vertices.push(new Vector3((14 * x + (-22) * z) / n, position[i + 1] + 0.9, ((-22) * x - 14 * z) / n))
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
    result = { d: p.z, y: p.y, kind: detail[a * 3 + 2] }
  }
  return result
}
const top = (x, d) => hit([x, 18, d], [0, -1, 0])
const front = (x, y) => hit([x, y, -4], [0, 0, 1])
function near(value, target, eps = 0.003) {
  assert.ok(Math.abs(value - target) < eps, `${value} vs ${target}`)
}

test('the exact tile ring selects the mesh, not other parts of the site', () => {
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
  assert.ok(index.length < 12000 * 3)
  assertTriangleAreas(vertices, index, 1e-9, 'triangle')
})

test('main gable drops faster to the park rear and keeps both chimney sites free above the ridge', () => {
  near(top(4.42, 0.8).y, 6.799)
  near(top(4.42, 5.9).y, 6.28)
  near(top(4.42, 3.13).y, 9.11)
  near(top(0.43, 3.13).y, 9.11)
  near(top(11.1, 3.13).y, 9.11)
})

test('southeast face: five recessed sashes, left door, contrasting shutter depths', () => {
  for (const x of [2.02, 5.4, 8.88]) {
    near(front(x + 0.14, 4.1).d, 0.162)
    assert.equal(front(x + 0.14, 4.1).kind, 9.375)
    near(front(x + 0.91, 4.1).d, -0.112)
    if (x > 3) near(front(x + 0.14, 1.43).d, 0.162)
  }
  near(front(1.76, 1.4).d, 0.2)
  near(front(2.26, 1.2).d, 0.07)
})

test('divided glass steps behind the meeting rails, two rows above upstairs and three downstairs', () => {
  for (const x of [2.02, 5.4, 8.88]) {
    const u = x + 0.13
    near(front(u, 4.57).d, 0.09) // upper muntin
    near(front(u, 4.45).d, 0.122)
    near(front(u, 4.27).d, 0.052)
    near(front(u, 4.15).d, 0.162)
    if (x === 2.02) continue
    for (const y of [1.53, 1.85]) near(front(u, y).d, 0.13)
    for (const y of [1.37, 1.69, 2]) assert.equal(front(u, y).kind, 9.375)
    near(front(u, 1.19).d, 0.092)
    near(front(u, 1.04).d, 0.202)
    for (const dx of [-0.255, 0, 0.255]) near(front(x + dx, 1.69).d, 0.136)
  }
})

test('shutter panels sit behind stiles and cross rails; the entry has a deep slot beside the leaf', () => {
  for (const side of [-1, 1]) {
    const center = 5.4 + side * 0.91
    near(front(center, 1.4).d, -0.112)
    near(front(center, 1.05).d, -0.15)
    near(front(center + side * 0.2, 1.4).d, -0.151)
    near(front(center + side * 0.2, 1.05).d, -0.172)
  }
  near(front(1.56, 1.6).d, 0.143)
  near(front(1.91, 1.6).d, 0.2)
  near(front(2.08, 1.6).d, 0.05)
  near(front(2.3, 1.73).d, 0.09)
  near(front(2.3, 1.8).d, 0.07)
})

test('brick pairs alternate with full faces around the door fan, over a continuous infill', () => {
  near(front(2.02, 2.35).d, -0.05)
  near(front(2.02, 2.47).d, -0.09)
  near(front(2.02, 2.525).d, -0.082)
  near(front(2.02, 2.59).d, -0.09)
  for (const x of [1.945, 2.095]) near(front(x, 2.525).d, -0.09)
})

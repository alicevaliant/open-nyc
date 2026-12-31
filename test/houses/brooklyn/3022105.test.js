import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseTile, packHouse, assertTriangleAreas } from '../../../support/house-mesh.js'
import { Ray, Vector3 } from 'three'
import { features } from '../../../src/tiles.js'
import { TILE } from '../../../src/geo.js'
import { studiesFor } from '../../../src/study.js'
import { draw } from '../../../src/houses/brooklyn/3022105.js'
import spec from '../../../surveys/3022105.json' with { type: 'json' }

const { position, detail, index } = packHouse(draw, spec)
const vertices = []
// From the decoded front seam, metres to street right, up and inward.
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - 3059 * TILE / 4096
  const z = position[i + 2] - 10819 * TILE / 4096
  const n = Math.hypot(21, 13)
  vertices.push(new Vector3((21 * x + 13 * z) / n, position[i + 1] + 0.68, (13 * x - 21 * z) / n))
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

test('9th Street: low sloping tail, mansard, two raised corners and central hip', () => {
  near(top(5, 13).y, 5.065)
  near(top(5, 17).y, 4.739)
  assert.equal(top(0.4, 13), undefined)
  near(top(1.83, 1.76).y, 12.65)
  near(top(9.57, 1.76).y, 12.65)
  near(top(5, 3).y, 11.54)
  near(top(5.944, 6.585).y, 16.885)
})

test('paired second floor, three-plane bays and a recessed entry behind the canopy', () => {
  for (const x of [2.04, 4.97, 8.55]) {
    for (const offset of [-0.37, 0.37]) {
      const hit = front(x + offset, 5.92)
      assert.equal(hit.kind, 9.25)
      near(hit.d, 0.13)
    }
    near(front(x, 7.46).d, -0.233)
    if (x === 4.97) continue
    near(front(x, 2.66).d, -1.135)
    for (const offset of [-0.866, 0.866]) {
      const side = front(x + offset, 2.66)
      assert.ok(side.d > -1 && side.d < -0.15)
      assert.equal(side.kind, 9.375)
    }
  }
  near(front(4.73, 2.35).d, 0.213)
  near(front(4.08, 3.15).d, -1.408)
  near(top(4.8, -1.3).y, 4.96)
})

test('rounded porch knees clear a recessed arched fanlight', () => {
  const light = front(4.97, 3.79)
  assert.equal(light.kind, 9.375)
  near(light.d, 0.243)
  for (const sign of [-1, 1]) {
    near(front(4.97 + sign * 0.48, 3.79).d, -0.03)
    near(front(4.97 + sign * 0.75, 4.19).d, -1.408)
  }
})

test('divided pairs below the fan-headed dormer and two dentilled caps', () => {
  for (const x of [2.04, 4.97, 8.55]) {
    for (const offset of [-0.36, 0.36]) {
      near(front(x + offset, 5.89).d, 0.111)
      near(front(x + offset, 6.77).d, 0.111)
    }
  }
  assert.equal(front(5.44, 10.37).kind, 9.375)
  for (const x of [4.608, 6.272]) assert.equal(front(x + 0.075, 9.2).kind, 9.375)
  for (const x of [1.81, 9.58]) {
    near(front(x, 12.31).d, 0.339)
    near(front(x + 0.065, 12.31).d, 0.263)
  }
})

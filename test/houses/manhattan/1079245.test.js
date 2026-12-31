import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseFixture, packMatchedRing, rotatedPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { Matrix3, Vector3 } from 'three'
import { features } from '../../../src/tiles.js'
import { TILE } from '../../../src/geo.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/1079245.json' with { type: 'json' }

const { tile, match, feature } = loadHouseFixture(spec, studiesFor)
const { position, index, detail } = packMatchedRing(match, feature, 1079245)
const points = rotatedPoints(position, spec.ring)

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 130, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

// Map front-plane metres back to the original preview via the two diagonals.
function projection(corners, width, height) {
  const [a, b, c, d] = corners.map(([x, y]) => new Vector3(x, y, 1))
  const basis = new Matrix3().set(b.x, d.x, a.x, b.y, d.y, a.y, 1, 1, 1)
  const scale = c.applyMatrix3(basis.invert())
  a.multiplyScalar(-scale.z)
  b.multiplyScalar(scale.x).sub(a)
  d.multiplyScalar(scale.y).sub(a)
  return (x, y, u, v) => {
    const q = a.clone().addScaledVector(b, x / width).addScaledVector(d, 1 - y / height)
    assert.ok(Math.hypot(q.x / q.z - u, q.y / q.z - v) < 4, `missed ${u},${v}`)
  }
}

test('1079245 mesh limits its frontage projection, and has no collapsed triangles', () => {
  assert.ok(index.length < 36000)
  for (const p of points) assert.ok(p.z < 1.9 && p.y > -0.7)
  assertTriangleAreas(points, index, 1e-9)
})

test('Mott flanks have recessed lancets, separate hoods and a clear central map part', () => {
  const photo = spec.sources[0]
  const check = projection(photo.controlsPx, 18.5, 12.1)
  for (const point of photo.controlsCheck) check(...point)
  for (const x of spec.fit.axes) {
    near(front(x + 0.14, 7.81).z, -0.23)
    near(front(x + 1.06, 7.81).z, 0.105)
    near(front(x, 3.39).z, 1.34)
    near(front(x + 0.09, 1.7).z, -0.23)
  }
  const tower = [...features(tile.building)].find(f => f.id === 2478429440)
  assert.equal(match(tower, tower.loadGeometry(), 1079245), undefined)
})

test('Mott pairs under stacked circles, Mosco triplets above and below a broad transom', () => {
  for (const x of spec.fit.axes) {
    near(front(x, 7.81).z, -0.077)
    for (const side of [-1, 1]) {
      near(front(x + side * 0.475, 7.81).z, -0.23)
      near(front(x + side * 0.475, 9.81).z, -0.099)
    }
    for (const [y, radius] of [[10.16, 0.43], [10.86, 0.24]]) {
      near(front(x, y).z, -0.23)
      assert.ok(front(x + radius, y).z > -0.12)
    }
  }
  const [a, b] = [spec.ring[5], spec.ring[0]]
  const span = Math.hypot(b[0] - a[0], b[1] - a[1]) * TILE / 4096
  const side = meshProbe(rotatedPoints(position, [a, b]), index, detail)
  const mosco = (d, y) => side([span - d, y, 2], [0, 0, -1]).z
  for (const d of spec.fit.sideDepths) {
    for (const y of [3.45, 7.81]) {
      for (const offset of [-0.69, 0, 0.69]) near(mosco(d + offset, y), -0.23)
      for (const offset of [-0.35, 0.35]) near(mosco(d + offset, y), -0.077)
    }
    near(mosco(d, 4.81), -0.05)
    near(mosco(d, 5.15), -0.136)
    near(mosco(d, 5.44), -0.05)
  }
})

test('Mosco lights extend below the Mott sills; nave peak is not the steeple', () => {
  for (const d of spec.fit.sideDepths) {
    const light = probe([-2, 3.45, -d - 0.14], [1, 0, 0])
    near(light.kind, 9.375)
    assert.ok(light.x > 0.19 - 0.02 * d)
  }
  for (const x of [1, 9.08, 16.42]) near(top(x, 15).y, 16.4 - 0.475 * Math.abs(x - 9.08))
  assert.ok(points.every(p => p.y < 16.41))
})

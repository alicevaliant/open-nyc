import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseFixture, packMatchedRing, rotatedPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { Matrix3, Vector3 } from 'three'
import { features } from '../../../src/tiles.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/1024993.json' with { type: 'json' }

const { tile, match, feature } = loadHouseFixture(spec, studiesFor)
const { position, index, detail } = packMatchedRing(match, feature, 1024993)
const points = rotatedPoints(position, spec.ring)

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 40, -d], [0, -1, 0])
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

test('302 West 45th: only the long street part is replaced', () => {
  for (const id of [2884290912, 2884290922]) {
    const part = [...features(tile.building)].find(f => f.id === id)
    assert.equal(match(part, part.loadGeometry(), spec.bin), undefined)
  }
  assert.ok(index.length / 3 < 12000 && position.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-9)
  near(top(9, 2).y, 15.51)
  near(top(34, 2).y, 16.33)
  near(top(14.7, 13).y, 17.11)
  near(top(18, 25.5).y, 15.72)
  near(top(6, 29).y, 7.6)
  near(top(18, 0).y, 17.44)
  assert.equal(top(18, 29), undefined)
})

test('302 West 45th: taller second arches, recessed arcade and asymmetric groups of round heads', () => {
  const photo = spec.sources[0], { width, cap, axes, lights } = spec.fit
  const check = projection(photo.controlsPx, width, cap)
  for (const [j, px] of photo.crownsPx.entries()) {
    const x = (axes[j + 1] + axes[j + 2]) / 2, y = j === 0 || j === 8 ? 9.03 : 8.175
    check(x, y, ...px)
    near(front(x, y - 0.16).z, 0.09)
    near(front(x, y + 0.08).z, 0)
    assert.ok(front(x, y - 0.8).z < -0.7)
  }
  let i = 0
  for (const row of [0, 1, 3, 2]) {
    const [, crown, , ...xs] = lights[row]
    for (const x of xs) {
      check(x, crown, ...photo.windowTopsPx[i++])
      const pane = front(x, crown - 0.15)
      near(pane.z, -0.19)
      near(pane.kind, 9.375)
      near(front(x, crown + 0.06).z, 0.0144)
      near(front(x, crown + 0.10).z, 0)
    }
  }
  near(top(6, -2.6).y, 3.93)
  assert.equal(top(14, -2.6), undefined)
  assert.equal(top(6, -4.1), undefined)
  assert.ok(front(18.94, 1.6).z > -0.15)
  assert.ok(front(20.4, 1.6).z < -1.5)
})

test('302 West 45th: lower triples cut through both the spandrel and the upper field', () => {
  const [, , width, ...xs] = spec.fit.lights[4]
  for (const x of xs) {
    // Below the lobby slab, through its height and above the masonry seam.
    for (const y of [8.77, 9.07, 9.52]) {
      const glass = front(x + 0.13, y)
      near(glass.z, -0.19)
      near(glass.kind, 9.375)
    }
    for (const side of [-1, 1]) {
      near(probe([x, 9.07, -0.09], [side, 0, 0]).x, x + side * width / 2)
      near(front(x + side * (width / 2 + 0.05), 9.07).z, 0)
    }
  }
  // The fourth sill is partly screened by the raised stone arch, not vice versa.
  near(front(35.89, 8.55).z, 0.09)
  near(front(36.30, 8.33).z, 0)
  near(front(36.30, 8.43).z, 0.085)
})

test('302 West 45th: recessed door panes, twin head returns and curved gallery underside', () => {
  for (const [x, z] of [[5.185, -0.83], [20.19, -1.72]]) {
    const pane = front(x, 1.8)
    near(pane.kind, 9.25)
    near(pane.z, z - 0.03)
    near(probe([x, 1.8, z - 0.015], [1, 0, 0]).x, x + 0.4)
  }
  near(probe([20.19, 1.8, -1.8], [1, 0, 0]).x, 20.69)
  for (const x of [5.035, 6.375]) {
    near(probe([x, 5.6, -1.86], [0, 1, 0]).y, 6.24)
    near(probe([x, 5.6, -1.86], [1, 0, 0]).x, x + 0.5)
  }
  for (const z of [-0.82, -1.24]) {
    near(probe([20.71, 2.6, z], [0, 1, 0]).y, 3.49)
    near(probe([19.53, 2.6, z], [0, 1, 0]).y, 3.22)
  }
})

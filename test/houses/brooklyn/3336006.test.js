import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseTile, packMatchedRing, rotatedPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { Matrix3, Vector3 } from 'three'
import { features } from '../../../src/tiles.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/3336006.json' with { type: 'json' }

const tile = loadHouseTile(spec.tile.join('-'))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature && f.loadGeometry().some(r => match(f, [r], spec.bin)))
const { position, index, detail } = packMatchedRing(match, feature, 3336006)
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
    assert.ok(Math.hypot(q.x / q.z - u, q.y / q.z - v) < 6, `missed ${u},${v}`)
  }
}

test('3336006 mesh limits its frontage projection, and has no collapsed triangles', () => {
  assert.ok(index.length <= 36000)
  for (const p of points) assert.ok(p.z < 1.6 && p.y > -0.7)
  assertTriangleAreas(points, index, 1e-9)
})

test('Goldman Center: two slender windows flanking an arched casement and lantern-lit portal', () => {
  const { fit, sources: [{ controlsPx, marksPx }] } = spec
  const [l, x, r] = fit.axes
  const project = projection(controlsPx, fit.width, fit.cornice)
  const scale = fit.cornice / 10.16
  for (const [u, sill, marks] of [[l, 1.66, marksPx.left], [r, 1.59, marksPx.right]]) {
    project(u - 0.342, sill * scale, ...marks[0])
    project(u + 0.342, sill * scale, ...marks[1])
    project(u, 8.552 * scale, ...marks[2])
    near(front(u + 0.125, 2.4 * scale).z, -0.225)
  }
  project(x - 0.99, 5 * scale, ...marksPx.sill[0])
  project(x + 0.99, 5 * scale, ...marksPx.sill[1])
  project(x, 9.02 * scale, ...marksPx.center[2])
  project(x, 3.735 * scale, ...marksPx.door[2])
  project(5.55, fit.crest, ...marksPx.peak[0])
  near(front(x + 0.26, 6.3 * scale).z, -0.294)
  near(front(x + 0.26, 6.3 * scale).kind, 9.375)
  near(front(x + 0.26, 2.15 * scale).z, -0.39)
  near(front(x + 1.24, 2.8 * scale).z, 0.399)
  near(top(x + 0.2, -0.38).y, 0.66 * scale)
})

test('Kane Street: four heavy side rails, clear central fan and rolled stone heads', () => {
  const { fit, sources: [{ controlsPx }] } = spec
  const [, x, r] = fit.axes
  const scale = fit.cornice / 10.16
  const project = projection(controlsPx, fit.width, fit.cornice)
  // Sample off the central mullion. A thick rail covers both shoulders,
  // not just the middle of the bar, with glass immediately above.
  for (const [y, row] of [[2.75, 523], [4.41, 434], [6.08, 342], [7.75, 256]]) {
    project(r, y * scale, 566, row)
    for (const dy of [-0.035, 0.035]) near(front(r + 0.13, (y + dy) * scale).z, -0.165)
    near(front(r + 0.13, (y + 0.1) * scale).kind, 9.375)
  }
  for (const u of [r - 0.171, r + 0.171]) near(front(u, 8.36 * scale).z, -0.169)
  for (const y of [7.8, 8.05, 8.47]) near(front(x, y * scale).kind, 9.375)
  project(x, 10.105 * scale, 322, 130)
  const lip = front(x + 0.02, 10.105 * scale)
  near(lip.z, 0.287)
  assert.ok(front(x + 0.02, 10.04 * scale).z < lip.z - 0.1)
  for (const side of [-1, 1]) near(front(x + side * 2.075, 5 * scale).z, lip.z)
})

test('Kane Street: the bowed cap flattens above paired door leaves', () => {
  const { fit, sources: [{ controlsPx }] } = spec
  const x = fit.axes[1], scale = fit.cornice / 10.16
  const project = projection(controlsPx, fit.width, fit.cornice)
  for (const [dx, y, col, row] of [[0, 4.63, 322, 423], [1.38, 4.32, 397, 438]]) {
    project(x + dx, y * scale, col, row)
    near(front(x + dx, (y - 0.03) * scale).z, 0.336)
    assert.ok(front(x + dx, (y + 0.03) * scale).z < 0.2)
  }
  for (const dx of [-0.7, -0.3, 0.3, 0.7]) {
    near(front(x + dx, 1.3 * scale).z, -0.39)
    near(front(x + dx, 1.59 * scale).z, -0.34)
    near(front(x + dx, 2.4 * scale).z, -0.39)
  }
})

test('Kane Street: the court stays open between two separately fitted roof profiles', () => {
  near(top(5.55, 2).y, 13.02)
  near(top(1, 2).y, 8.92)
  near(top(5, 12).y, 12.297)
  assert.equal(top(12, 12), undefined)
  near(top(12, 24).y, 8.88)
  near(top(21, 20).y, 14.463)
  near(top(30, 20).y, 13.723)
  near(top(33, 3).y, 24.432)
})

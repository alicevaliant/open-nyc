import test from 'node:test'
import assert from 'node:assert/strict'
import { packMatchedRing, rotatedPoints, assertTriangleAreas, meshProbe } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Matrix3, Vector3 } from 'three'
import { decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/3055373.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature && f.loadGeometry().some(r => match(f, [r], spec.bin)))
const { position, index, detail } = packMatchedRing(match, feature, 3055373)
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

test('3055373 mesh limits its frontage projection, and has no collapsed triangles', () => {
  assert.ok(index.length <= 36000)
  for (const p of points) assert.ok(p.z < 0.72 && p.y > -0.7)
  assertTriangleAreas(points, index, 1e-9)
})

test('Emmanuel: two tower triplets, traceried great window and three pointed portals', () => {
  const { fit, sources: [{ controlsPx, marksPx }] } = spec
  const project = projection(controlsPx, fit.width, fit.cornice)
  for (const [i, x] of fit.triplets.flat().entries()) {
    project(x, 18.455, ...marksPx.towerupper[i])
    near(front(x, 16.07).z, -0.52)
    near(front(x, 16.07).kind, 9.375)
  }
  for (const [i, x] of fit.portals.entries()) {
    project(x, 5.216, ...marksPx.doors[i])
    project(x, 3.19, ...marksPx.doors[i + 3])
    project(x, i === 1 ? 7.61 : 7.34, ...marksPx.gable[i])
    near(front(x + 0.22, 1.91).z, -0.69)
    near(front(x, 4.68).z, -0.74)
  }
  project(12.11, 24.98, ...marksPx.crest[1])
  project(12.11, 26.648, ...marksPx.crest[0])
  for (const x of [9.95, 11.36, 12.78, 14.18]) {
    near(front(x, 9.67).z, -1.03)
    near(front(x, 9.67).kind, 9.375)
  }
  near(front(12.07, 9.67).z, -0.69)
  near(probe([10, 9.76, -0.48], [1, 0, 0]).x, 14.97)
  near(probe([11.9, 2.5, -0.33], [1, 0, 0]).x, 13.346)
})

test('Emmanuel: flat tower roofs, intersecting pitches and low annex', () => {
  near(top(3.5, 2.7).y, 21.636)
  near(top(21.51, 3.68).y, 21.408)
  near(top(8, 15).y, 18.945)
  near(top(16, 15).y, 20.366)
  near(top(11, 40).y, 20.475)
  near(top(6, 36).y, 18.577)
  near(top(-6, 14).y, 10.474)
  assert.equal(top(-3.5, 3), undefined)
})

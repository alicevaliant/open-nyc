import test from 'node:test'
import assert from 'node:assert/strict'
import { packMatchedRing, rotatedPoints, assertTriangleAreas, meshProbe } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Matrix3, Vector3 } from 'three'
import { decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1007397.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const { position, index, detail } = packMatchedRing(match, feature, 1007397)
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

test('1007397 mesh limits its frontage projection, and has no collapsed triangles', () => {
  assert.ok(index.length <= 36000)
  for (const p of points) assert.ok(p.z < 0.5 && p.y > -0.7)
  assertTriangleAreas(points, index, 1e-9)
})

test('Bowery: four segmental openings, four round arches and five high windows', () => {
  const { fit, sources: [{ controlsPx, marksPx }] } = spec
  const check = projection(controlsPx, fit.width, fit.eave)
  for (const [i, x] of fit.upperAxes.entries()) {
    check(x - 0.51, 16.59, ...marksPx.upper[2 * i])
    check(x + 0.51, 14.76, ...marksPx.upper[2 * i + 1])
    near(front(x, 16.1).z, -0.25)
    near(front(x, 16.1).kind, 9.375)
  }
  for (const [i, x] of fit.arcadeAxes.entries()) {
    const radius = [1.08, 1.07, 1.02, 1.02][i]
    check(x, 13.025, ...marksPx.roundHeads[i])
    check(x - radius, 9.1, ...marksPx.tall[2 * i])
    check(x + radius, 5.75, ...marksPx.tall[2 * i + 1])
    near(front(x, 12.27).kind, 9.375)
    near(front(x, 7.72).z, -0.31)
    near(front(x, 9.6).z, 0.047)
  }
  for (const [i, x] of fit.groundAxes.entries()) {
    const r = fit.groundRadii[i]
    check(x - r, 3.76, ...marksPx.low[2 * i])
    check(x + r, 0, ...marksPx.low[2 * i + 1])
    check(x, 4.15, ...marksPx.segmentHeads[i])
    near(front(x + 0.2, 3.94).z, i ? -0.32 : -0.5)
  }
  check(9.57, 22.58, ...marksPx.gable)
  for (const x of [2.02, 8.6, 9.57, 10.54]) near(front(x, 19.71).kind, 9.375)
})

test('Bowery roof falls behind the dormers and steps down twice at the rear', () => {
  near(top(6, 3).y, 22.275)
  near(top(6, 9).y, 21.521)
  near(top(12, 11).y, 23.29)
  near(top(8, 13.5).y, 23.74)
  near(top(8, 23).y, 13.892)
  near(top(12, 28).y, 3.84)
  near(top(6, 28).y, 17.83)
})

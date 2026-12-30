import test from 'node:test'
import assert from 'node:assert/strict'
import { packMatchedRing, rotatedPoints, assertTriangleAreas, meshProbe } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Matrix3, Vector3 } from 'three'
import { decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1005808.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const { position, index, detail } = packMatchedRing(match, feature, 1005808)
const points = rotatedPoints(position, spec.ring)

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 40, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('1005808 mesh limits its frontage projection, and has no collapsed triangles', () => {
  assert.ok(index.length <= 36000)
  for (const p of points) assert.ok(p.z < 2.61 && p.y > -0.7)
  assertTriangleAreas(points, index, 1e-9)
})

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
    assert.ok(Math.hypot(q.x / q.z - u, q.y / q.z - v) < 5, `missed ${u},${v}`)
  }
}

test('Meseritz: entry, oculi and upper arch follow the 2022 photo', () => {
  const photo = spec.sources[0], fit = spec.fit
  const check = projection(photo.controlsPx, fit.frontWidth, fit.controlHeight)
  const [x, y, spring, r] = fit.entry
  check(x, spring + r, ...photo.marksPx['door crown'])
  check(x + r, y, ...photo.marksPx.landing)
  check(fit.upperAxes[1], 10.803, ...photo.marksPx['upper center crown'])
  for (const [j, u] of fit.lowerAxes.entries()) {
    check(u, fit.oculusHeight, ...photo.marksPx.oculi[j])
    check(u, 3.521, ...photo.marksPx['lower sills'][j])
    near(front(u, 4.13).z, -0.215)
    near(front(u, 6.62).z, -0.221)
    near(front(u + 0.498, 6.62).z, 0.133)
  }
  near(front(3.34, 10.52).z, -0.215)
  near(front(3.34, 8.2).z, 0.309)
  near(top(3.31, -0.405).y, 1.61)
  near(top(3.31, -2.32).y, 1.61 / 9)
})

test('Meseritz: segmental crown above two slopes draining towards the middle', () => {
  near(top(3.32, 0.1).y, 13.28)
  near(top(4, 2).y, 12.24234)
  near(top(4, 13.5).y, 11.715295)
  near(top(4, 25).y, 12.288225)
  assert.equal(top(4, 27), undefined)
})

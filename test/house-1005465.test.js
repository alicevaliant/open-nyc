import test from 'node:test'
import assert from 'node:assert/strict'
import { packMatchedRing, rotatedPoints, assertTriangleAreas, meshProbe } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Matrix3, Vector3 } from 'three'
import { decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1005465.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const { position, index, detail } = packMatchedRing(match, feature, 1005465)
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

test('1005465 mesh limits its frontage projection, and has no collapsed triangles', () => {
  assert.ok(index.length <= 36000)
  for (const p of points) assert.ok(p.z < 2.1 && p.y > -0.7)
  assertTriangleAreas(points, index, 1e-9)
})

test('Broome Street: paired recessed lights, thresholds and central rose align to photo controls', () => {
  const check = projection(spec.sources[0].controlsPx, 6.304, 9.78)
  check(3.13, 6.55, 249, 312)
  check(3.14, 10.71, 250, 18)
  check(1.04, 10.41, 109, 40)
  check(2.35, 3.07, 193, 562)
  check(3.91, 0.57, 298, 740)
  check(0.45, 7.31, 66, 261)
  check(5.83, 4.04, 430, 490)
  for (const x of [1.01, 5.27]) {
    for (const y of [2.73, 6.21]) {
      near(front(x, y).z, -0.087)
      for (const offset of [-0.264, 0.264]) near(front(x + offset, y).kind, 9.375)
    }
  }
  near(front(3.13, 6.55).z, 0.018)
  near(front(3.13, 7.41).z, 0.206)
  near(top(3.14, -0.3).y, 0.57)
  near(top(3.14, -0.82).y, 0.19)
})

test('Broome Street: rear fall and three rooftop rises on the notched footprint', () => {
  near(top(3, 2).y, 9.47 - 0.03163 * 2)
  near(top(3, 18).y, 9.47 - 0.03163 * 18)
  near(top(3, 4.5).y, 10.46)
  near(top(3, 10).y, 10.1)
  near(top(3, 16).y, 9.9)
  assert.equal(top(7.42, 5), undefined)
  assert.ok(top(7.42, 12))
})

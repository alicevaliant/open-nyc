import test from 'node:test'
import assert from 'node:assert/strict'
import { rotatedPoints, assertTriangleAreas, meshProbe } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Matrix3, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1010252.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1010252))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1010252)(m)
const { position, index, detail } = m.pack()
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

test('1010252 mesh limits its frontage projection, and has no collapsed triangles', () => {
  assert.ok(index.length <= 36000)
  for (const p of points) assert.ok(p.z < 2.1 && p.y > -0.7)
  assertTriangleAreas(points, index, 1e-9)
})

test('Sixth Avenue: fanlights and portico align with front-plane marks', () => {
  const { controlsPx, marksPx } = spec.sources[0]
  const check = projection(controlsPx, spec.fit.width, 9.52)
  for (let i = 0; i < 2; i++) {
    const x = spec.fit.windowAxes[i]
    check(x, 7.42, ...marksPx.windowCrowns[i])
    check(x, 2.8, ...marksPx.windowFeet[i])
    check(spec.fit.columnAxes[i], 1.21, ...marksPx.columnFeet[i])
    check(spec.fit.pierAxes[i], 8.89, ...marksPx.pierNecks[i])
    near(front(x, 5.7).kind, 9.375)
    near(front(x + 0.23, 7.15).kind, 9.375)
    near(front(spec.fit.pierAxes[i], 7).z, 0.14)
    assert.ok(front(spec.fit.columnAxes[i], 5).z > -0.04)
  }
  near(front(10.58, 3.4).z, -3.4)
  near(front(10, 16.9).z, 0.08)
  near(front(10, 0.11).z, 1.404)
})

test('The 15.22 m ridge tracks the skew of the lot at both ends', () => {
  for (const d of [2, 26]) {
    const x = spec.fit.width / 2 + 2.483 * d / 31.665
    near(top(x, d).y, 15.223)
    for (const offset of [-7, 7]) near(top(x + offset, d).y, 12.782)
  }
})

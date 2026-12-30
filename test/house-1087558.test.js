import test from 'node:test'
import assert from 'node:assert/strict'
import { rotatedPoints, assertTriangleAreas, meshProbe } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Matrix3, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1087558.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1087558))
assert.equal(rings.length, 1)
// The other through-lot in this same feature belongs to 495 Broadway.
const other = feature.loadGeometry().filter(r => match(feature, [r], 1007252))
assert.equal(other.length, 1)
assert.equal(match(feature, other, 1087558), undefined)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1087558)(m)
const { position, index, detail } = m.pack()
const points = rotatedPoints(position, spec.ring)

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 65, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('1087558 mesh limits its frontage projection, and has no collapsed triangles', () => {
  assert.ok(index.length <= 36000)
  for (const p of points) assert.ok(p.z < 0.35 && p.y > -0.7)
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

test('501 Broadway: projected header centers and trim endpoints, fins outboard of glazing', () => {
  const { controlsPx, marks } = spec.sources[0]
  const check = projection(controlsPx, spec.fit.width, spec.fit.parapet)
  for (const [x, y, u, v] of marks) {
    const p = front(x, y - 0.005)
    check(p.x, p.y, u, v)
    if (y > 26) near(p.z, 0.156)
    else assert.ok(p.z > 0)
  }
  for (const y of [8.1, 12.3, 17.05, 21, 23.1]) {
    near(front(2.684, y).z, 0.241)
    near(front(4.21, y).z, 0.165)
    for (const x of [1.24, 3.02, 4.73, 6.51]) assert.equal(front(x, y).kind, 9.375)
  }
})

test('501 Broadway: front terrace, low connecting roof and Mercer rise', () => {
  for (const [x, d, y] of [[3, 0.13, 27.04], [3, 4, 26.84], [6, 5, 31.38],
    [4, 16, 30.28], [4, 31, 7.37], [4, 40, 30.91], [4, 57, 35.09]]) {
    near(top(x, d).y, y)
  }
})

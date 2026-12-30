import test from 'node:test'
import assert from 'node:assert/strict'
import { packMatchedRing, rotatedPoints, assertTriangleAreas, meshProbe } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Matrix3, Vector3 } from 'three'
import { decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1032564.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const { position, index, detail } = packMatchedRing(match, feature, 1032564)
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
    assert.ok(Math.hypot(q.x / q.z - u, q.y / q.z - v) < 5, `missed ${u},${v}`)
  }
}

test('1032564 mesh limits its frontage projection, and has no collapsed triangles', () => {
  assert.ok(index.length < 36000)
  for (const p of points) assert.ok(p.z < 2.1 && p.y > -0.7)
  assertTriangleAreas(points, index, 1e-9)
})

test('Ohab Zedek: rose, five screened openings and tall flank sashes align with photo controls', () => {
  const photo = spec.sources[0]
  const check = projection(photo.controlsPx, 15.6063, 18.48)
  for (const point of photo.checksPx) check(...point)
  const { axis, spring, flanks } = spec.fit
  for (const x of flanks) {
    near(front(x + 0.079, 8.12).z, -0.202)
    assert.ok(front(x, 4.31).z > 0)
    near(front(x + 0.19, 1.47).z, -0.164)
  }
  for (let i = -2; i <= 2; i++) {
    const x = axis + i * 0.74
    assert.ok(front(x + 0.1, 7.02).z < -0.5)
  }
  near(front(axis, spring + 1.05).z, -0.295)
  near(front(axis + 0.57, 2.12).z, -0.51)
  near(front(axis + 0.47, 0.14).z, 1.967)
})

test('Ohab Zedek: high front rooms, low shoulder, cone and rear block', () => {
  near(top(2, 4).y, 19.3)
  near(top(6, 8).y, 21.77)
  near(top(9, 3).y, 22.08)
  near(top(2.1, 10).y, 16.38)
  near(top(7.637, 17.457).y, 21.891)
  near(top(7.637, 14.457).y, 21.891 - 3 * 0.54645)
  near(top(13.9, 25).y, 20.35)
  near(top(8, 25).y, 18.26)
})

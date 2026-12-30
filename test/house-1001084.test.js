import test from 'node:test'
import assert from 'node:assert/strict'
import { packMatchedRing, rotatedPoints, assertTriangleAreas, meshProbe } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Matrix3, Vector3 } from 'three'
import { decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1001084.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const { position, index, detail } = packMatchedRing(match, feature, 1001084)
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

test('1001084 mesh limits its frontage projection, and has no collapsed triangles', () => {
  assert.ok(index.length < 36000)
  for (const p of points) assert.ok(p.z < 1.9 && p.y > -0.7)
  assertTriangleAreas(points, index, 1e-9)
})

test('Liberty Street shaft has three paired groups, barred spandrels and a canted oriel below', () => {
  const photo = spec.sources[0]
  const check = projection(photo.controlsPx, 18.578, 57.115)
  // Recover each spandrel centerline from the relief edges, back off its
  // 11 cm lower margin and compare in the plane of the facade.
  for (const [x, y, u, v] of photo.controlsCheck) {
    const ends = points.filter(p => Math.abs(p.z - 0.047) < 0.001 &&
      Math.abs(p.y - y - 0.11) < 0.01 && Math.abs(p.x - x) < (x > 7 && x < 11 ? 1.19 : 1))
    assert.equal(ends.length, 2)
    check((ends[0].x + ends[1].x) / 2, ends[0].y - 0.11 - 18.52, u, v)
  }
  for (const x of spec.fit.axes) {
    near(front(x + 0.18, 20.36).z, -0.02)
    near(front(x, 18.52).z, 0.72)
    near(front(x, 75.635).z, 1.04)
  }
  near(front(6, 50).z, 0.31)
  near(front(9.15, 13.2).z, 1.28)
  assert.ok(front(7.5, 13.2).z < 1.1)
  near(front(2.16, 22.28).z, 0.11)
})

test('Liberty Place triplet, south cross gable, plateau and northwest interruption', () => {
  for (const d of [1.75, 3.55, 5.35]) {
    const hit = probe([-3, 20.5, -d], [1, 0, 0])
    near(hit.kind, 9.375)
  }
  near(top(9.18, 1).y, 110.7)
  near(top(9.74, 12).y, 117.17)
  near(top(5.15, 24.5).y, 116.42)
  const roof = top(5.75, 12).y
  assert.ok(roof > 109 && roof < 111)
})

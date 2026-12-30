import test from 'node:test'
import assert from 'node:assert/strict'
import { packMatchedRing, rotatedPoints, assertTriangleAreas, meshProbe } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Matrix3, Vector3 } from 'three'
import { decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1013721.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const { position, index, detail } = packMatchedRing(match, feature, 1013721)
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

test('1013721 mesh limits its frontage projection, and has no collapsed triangles', () => {
  assert.ok(index.length < 36000)
  for (const p of points) assert.ok(p.z < 2.24 && p.y > -0.7)
  assertTriangleAreas(points, index, 1e-9)
})

test('229 West 14th: projected reveals, fluting, arch, balcony and tile crown', () => {
  const { controlsPx, aperturesPx } = spec.sources[0]
  const check = projection(controlsPx, 7.69411, 10.04)
  for (const [i, [l, y, r, h]] of spec.fit.holes.entries()) {
    const [left, top, right, bottom] = aperturesPx[i]
    for (const x of [l, r]) for (const t of [y, h]) {
      assert.ok(points.some(p => Math.hypot(p.x - x, p.y - t, p.z - 1.46) < 0.001))
    }
    check(l, h, left, top)
    check(r, y, right, bottom)
  }
  near(front(0.931, 1.35).z, 0.956)
  near(front(3.87, 5.52).z, 0.85)
  near(front(3.87, 5.979).z, 1.735 + (1.48 - 1.314) * 0.22)
  for (const x of [2.062, 5.678]) {
    near(front(x, 3.99).z, 1.944)
    near(front(x, 1).z, 1.946)
  }
  near(front(3.87, 8.15).z, 2.102)
  near(top(3.87, -1.3).y, 11.43)
})

test('Guadalupe: high street parapet and roof break before the low wing', () => {
  near(top(3.8, 0.18).y, 20.41)
  near(top(3.8, 1.5).y, 19.242)
  near(top(3.8, 19.45).y, 18.19)
  near(top(3.8, 19.75).y, 11.435)
  near(top(4.6, 22.5).y, 12.7)
  near(top(3.8, 32.5).y, 10.993)
  assert.equal(top(3.8, 33.3), undefined)
})

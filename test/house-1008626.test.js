import test from 'node:test'
import assert from 'node:assert/strict'
import { packMatchedRing, rotatedPoints, assertTriangleAreas, meshProbe } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Matrix3, Vector3 } from 'three'
import { decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1008626.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const { position, index, detail } = packMatchedRing(match, feature, 1008626)
const points = rotatedPoints(position, spec.ring)

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 160, -d], [0, -1, 0])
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

test('Bobst Library: nine south head slots, five deep openings and split service bay', () => {
  const width = spec.fit.spanM, pitch = width / 9.55
  const check = projection(spec.sources[0].controlsPx, width, spec.fit.height)
  for (let i = 0; i < 9; i++) {
    const x = pitch * (i + 0.72)
    near(front(x, 40.5).z, -0.56)
    near(front(x, 6.3).z, 0)
    if (i >= 2 && i <= 6) {
      near(front(x, 3).z, -1.07)
      near(front(x + 0.5, 21).z, -0.39)
    }
  }
  near(front(46, 2.1).z, -0.84)
  near(front(52, 2.1).z, -0.77)
  check(pitch * 7.45 - 0.72, 5.77, 165, 570)
  check(pitch * 8.99, 5.77, 241, 558)
  check(pitch * 7.45, 41.76, 191, 113)
  check(pitch * 7.99, 39.72, 208, 111)
})

test('Bobst basal ring stops at the generated rooftop parts', () => {
  near(top(42, 12).y, 43.68)
  assert.ok(index.length <= 36000)
  for (const p of points) assert.ok(p.y <= 43.681 && p.z < 0.33)
  assertTriangleAreas(points, index, 1e-9)
})

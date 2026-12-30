import test from 'node:test'
import assert from 'node:assert/strict'
import { packMatchedRing, rotatedPoints, assertTriangleAreas, meshProbe } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Matrix3, Vector3 } from 'three'
import { decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1001064.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const { position, index, detail } = packMatchedRing(match, feature, 1001064)
const points = rotatedPoints(position, spec.ring)

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 115, -d], [0, -1, 0])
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

test('1001064 mesh limits its frontage projection, and has no collapsed triangles', () => {
  assert.ok(index.length < 36000)
  for (const p of points) assert.ok(p.z < 1.2 && p.y > -0.7)
  assertTriangleAreas(points, index, 1e-9)
})

test('West Street: segmental heads, paired shaft and three-storey crown', () => {
  const { axes, deck, shaft: [sill, pitch] } = spec.fit
  const check = projection(spec.sources[0].controlsPx, 46.819, deck)
  check(axes[1], 9.08, 123, 600)
  check(axes[3], 9.08, 228, 602)
  check(axes[6], 9.08, 367, 604)
  check(axes[4], sill, 276, 550)
  check(axes[1], 76.54, 153, 109)
  check(axes[7], 76.54, 371, 160)
  for (const x of axes.slice(1, -1)) {
    near(front(x, 8.83).z, -0.34)
    for (let i = 0; i < 13; i++) {
      const h = sill + pitch * i + 0.72
      for (const dx of [-0.89, 0.89]) near(front(x + dx, h).kind, 9.375)
      near(front(x, h).z, 0)
    }
    near(front(x, 69.32).z, -0.19)
    near(front(x, 76.21).z, -0.34)
  }
  near(front(axes[4], 3.22).z, 1.05)
})

test('West Street: mansard falls to the decorated screen and turns around the rear notch', () => {
  near(top(20, 1).y, 83.36)
  near(top(20.32, 6.42).y, 84.52 + 2.925 * 2.02)
  near(top(20, 10).y, 93.42)
  near(top(20, 15).y, 98.06)
  near(top(41, 18).y, 95.4)
  assert.equal(top(24, 22), undefined)
})

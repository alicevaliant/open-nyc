import test from 'node:test'
import assert from 'node:assert/strict'
import { packMatchedRing, rotatedPoints, assertTriangleAreas, meshProbe } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Matrix3, Vector3 } from 'three'
import { decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1001835.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const { position, index, detail } = packMatchedRing(match, feature, 1001835)
const points = rotatedPoints(position, spec.ring)

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 190, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.003, `${a} vs ${b}`)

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

test('1001835: registered shell is finite, triangulated and within budget', () => {
  assert.ok(index.length <= 36000)
  assert.ok(position.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-9)
})

test('Broadway: triple lunette heads, paired sashes and first belt project back to the archive view', () => {
  const src = spec.sources[0]
  const check = projection(src.controlsPx, 17.703, 55.5)
  for (const [i,x] of spec.fit.axes.entries()) {
    const arch = front(x,52.62)
    assert.equal(arch.kind,9.375)
    near(arch.z,0.22)
    check(arch.x,arch.y,...src.archHeadsPx[i])
    const panel = front(x,31.2)
    near(panel.z,0.39)
    check(panel.x,panel.y,...src.panelPx[i])
    for (const dx of [-0.76,0.76]) assert.equal(front(x+dx,31.2).kind,9.375)
    const belt=front([0,8.85,17.7][i],15.85)
    near(belt.z,0.69)
    check(belt.x,belt.y,...src.beltPx[i])
  }
  assert.ok(front(7.23,4).z > 2.44)
  near(front(8.85,9.25).z,2.82)
})

test('East roof break, clock rim and cap fit separate ranges; no second western roof', () => {
  near(top(10,71).y,57.58)
  near(top(10,115).y,54.18)
  near(top(9.04,9.07).y,79.15)
  near(front(11.74,70.98).z,-4.85)
  assert.equal(top(8,25),undefined)
})

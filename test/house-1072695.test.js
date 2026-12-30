import test from 'node:test'
import assert from 'node:assert/strict'
import { packMatchedRing, rotatedPoints, assertTriangleAreas, meshProbe } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Matrix3, Vector3 } from 'three'
import { decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1072695.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const { position, index, detail } = packMatchedRing(match, feature, 1072695)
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

test('1072695: registered shell is finite, triangulated and within budget', () => {
  assert.ok(index.length <= 36000)
  assert.ok(position.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-9)
})

test('West shaft: staggered sections, blind pier and upper glazing agree with source controls', () => {
  const src = spec.sources[0]
  const check = projection(src.controlsPx,22.9,57.6)
  for (const [i,x] of spec.fit.axes.entries()) {
    const y = 108+[0.71,-0.73,0,0,0,0][i]
    const p = front(x,y)
    near(p.z,[0.09-9.8,0.09-3.4,0.09,0.09,0.09,0.09][i])
    assert.equal(p.kind,9.375)
    check(p.x-4.8,p.y-69.3,...src.centresPx[i])
  }
  near(front(15.28,108).z,0)
  for (const [i,y] of [129,133.3,137.55,141.81].entries()) {
    const window = front(13.93,y)
    assert.equal(window.kind,9.375)
    check(window.x-4.8,window.y-69.3,388,src.penthouseRowY[i])
  }
})

test('71st: low podium, projecting shaft, stepped east end and split crown', () => {
  near(top(33,18).y,15.33)
  near(top(27.42,3.16).y,126.9)
  near(top(13,34).y,131.1)
  near(top(13,31.8).y,135.5)
  near(top(13,29).y,139.6)
  near(top(8,14).y,156.665)
  near(top(15,14).y,157.775)
})

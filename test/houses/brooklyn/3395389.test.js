import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseFixture, packMatchedRing, rotatedPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { Matrix3, Vector3 } from 'three'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/3395389.json' with { type: 'json' }

const { match, feature } = loadHouseFixture(spec, studiesFor)
const { position, index, detail } = packMatchedRing(match, feature, 3395389)
const points = rotatedPoints(position, spec.ring)

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 65, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('3395389 mesh limits its frontage projection, and has no collapsed triangles', () => {
  assert.ok(index.length <= 36000)
  for (const p of points) assert.ok(p.z < 1.45 && p.y > -0.7)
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

test('Grand Army Plaza: white courses on the podium and stepped runs of glass balconies', () => {
  const { baseLevels, upperLevels, frontWidth, controlHeight } = spec.fit
  const { controlsPx, upperPx, marksPx } = spec.sources[0]
  const lower = projection(controlsPx, frontWidth, controlHeight)
  for (let j=0;j<6;j++) {
    lower(1.28, baseLevels[j], ...marksPx[j ? `sill${j}` : 'header'])
    near(front(4.77, baseLevels[j]-0.09).z, 0.117)
    assert.equal(front(4.76, baseLevels[j]+1.36).kind, 9.375)
  }
  for (const h of baseLevels.slice(1,6)) near(front(16.2, h+0.58).z, 1.302)
  const upper = projection(upperPx, 19.3, 45.045-21.195)
  for (const [i,p] of marksPx.upperSills.entries()) {
    upper(0.44,upperLevels[i]-21.195,...p)
    near(front(7.64, upperLevels[i]+0.52).z, -6.058)
    near(front(17.5, upperLevels[i]+0.52).z, -7.6)
  }
})

test('Grand Army Plaza: low glass podium, tower, raised service block and back step', () => {
  near(top(24.44,4).y,21.195)
  near(top(15,13).y,45.045)
  near(top(20,36).y,52.395)
  near(top(19,64).y,42.085)
  assert.equal(top(33,37), undefined)
})

test('Grand Army Plaza: two projecting west guards near the corner and four near the far end', () => {
  // Shoot east at the oblique wall; positive offsets project towards the plaza.
  const west = (d, y) => 0.08424*d - probe([-3, y, -d], [1, 0, 0]).x
  const { baseLevels } = spec.fit
  for (const [d, floors] of [[6.25, [3, 4]], [52.4, [1, 2, 3, 4]]]) {
    for (const i of floors) {
      const y = baseLevels[i]
      near(west(d, y+0.62), 0.712)
      near(west(d, y+1.64), -1.45)
    }
  }
  for (const [d, i] of [[6.25, 2], [22.3, 5], [52.4, 5]]) {
    near(west(d, baseLevels[i]+0.62), 0)
    near(west(d, baseLevels[i]+1.64), -1.45)
  }
  near(west(6.25, 19.85), 0)
  near(west(16, 13.9), 0)
})

test('Grand Army Plaza: narrow split lights and pale strips across the glass guards', () => {
  const { controlsPx, upperPx } = spec.sources[0]
  const lower = projection(controlsPx, spec.fit.frontWidth, spec.fit.controlHeight)
  const upper = projection(upperPx, 19.3, 45.045-21.195)
  lower(1.9, 19.47, 189, 423)
  lower(5.58, 13.49, 242, 524)
  upper(18.23-4.54, 34.16-21.195, 327, 280)
  near(front(1.9, 19.47).z, 0.068)
  near(front(5.58, 13.49).z, 0.068)
  near(front(18.23, 34.16).z, -7.532)
  near(front(4.77, 13.49).z, 0)
  for (const y of spec.fit.baseLevels.slice(1,6)) {
    near(front(16.2, y+0.21).z, 1.34)
    assert.equal(front(16.2, y+0.58).kind, 9.375)
  }
})

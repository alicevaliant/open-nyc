import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseFixture, packMatchedRing, rotatedPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { Matrix3, Vector3 } from 'three'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/1044191.json' with { type: 'json' }

const { match, feature } = loadHouseFixture(spec, studiesFor)
const { position, index, detail } = packMatchedRing(match, feature, 1044191)
const points = rotatedPoints(position, spec.ring)

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 40, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('the packed shell and trim fit within the study budget', () => {
  assert.ok(index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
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
    assert.ok(Math.hypot(q.x / q.z - u, q.y / q.z - v) < 6, `missed ${u},${v}`)
  }
}

test('79th Street: canopy and two different recessed portals', () => {
  near(front(5.94, 2.95).z, 1.16)
  near(front(5.12, 1.6).z, -0.421)
  near(front(11.96, 1.3).z, -0.058)
  near(front(7.73, 0.59).z, 0.042)
  near(front(7.73, 2.18).z, 0)
  const photo = spec.sources[0]
  const check = projection(photo.streetPx, 32, spec.fit.parapet)
  const [[l, r, y], [a, b, h]] = spec.fit.portals
  const [strip, door] = photo.portalPx
  check(l, spec.fit.parapet, ...strip[0])
  check(r, spec.fit.parapet, ...strip[1])
  check(l, y, ...strip[2])
  check(r, y, ...strip[3])
  check(a, h, ...door[0])
  check(b, h, ...door[1])
})

test('Second Avenue: thirteen axes, five staggered ranks and continuous high glass', () => {
  const photo = spec.sources[0]
  const [x, pitch, y, step] = spec.fit.screen
  const check = projection(photo.annexPx, 14.6, spec.fit.annex)
  const fromAvenue = (u, h) => probe([-2, h, -30.992 + u], [1, 0, 0])
  for (let i = 0; i < 13; i++) {
    const u = x + pitch * i
    check(u, y, ...photo.screenCentersPx[i])
    for (let row = 0; row < 5; row++) {
      const height = y - row * step
      assert.equal(fromAvenue(u + 0.1, height).kind, 9.375)
      assert.equal(fromAvenue(u + 0.5, height).kind, 0)
      assert.ok(fromAvenue(u + 0.5, height).x < -0.21)
      if (i < 12) assert.ok(fromAvenue(u + 0.5, height + step / 2).x > 0.07)
    }
  }
  assert.equal(fromAvenue(5.6, 15.1).kind, 9.375)
})

test('Second Avenue: split ribs terminate in broad heads and staggered narrow feet', () => {
  const { ring, sources: [photo], fit } = spec
  const facade = rotatedPoints(position, [ring[5], ring[0]])
  const hit = meshProbe(facade, index, detail)
  const depth = (u, y) => hit([u, y, 2], [0, 0, -1]).z
  const [first, pitch, top] = fit.screen
  for (let i = 0; i < 13; i++) {
    const axis = first + i * pitch, rib = axis + pitch / 2
    near(depth(axis, 13.78), 0.36)
    near(depth(rib, 13.78), 0)
    near(depth(rib, 3.8), 0.36)
    near(depth(axis, 3.8), -0.09)
    near(depth(rib - 0.08, top), 0.36)
    near(depth(rib, top), 0.255)
    near(depth(rib + 0.08, top), 0.36)
  }
  const start = 14.592, check = projection(photo.avenuePx, fit.depth, fit.parapet)
  for (const [i, x] of [2.58, fit.depth - 2.82].entries()) {
    check(x, fit.parapet, ...photo.seamsPx[i])
    near(depth(start + x, 6), -0.046)
    near(depth(start + x + 0.1, 6), 0)
  }
})

test('lower west roof behind a continuous parapet and notched upper return', () => {
  near(top(6, 0.31).y, 12.37)
  near(top(25, 0.31).y, 12.37)
  near(top(6, 6).y, 11.09)
  near(top(25, 6).y, 8.82)
  near(top(25, 20).y, 17.1)
  near(top(12, 29).y, 19.59)
  near(top(29, 25).y, 19.65)
  near(top(29, 14).y, 13.79)
  assert.equal(top(31, 28), undefined)
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Matrix3, Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1012281.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1012281))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1012281)(m)
const { position, index, detail } = m.pack()
const [a, b] = spec.ring
const angle = Math.atan2(b[1] - a[1], b[0] - a[0])
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
  points.push(new Vector3(x, position[i + 1] + 0.68, z).applyAxisAngle(new Vector3(0, 1, 0), angle))
}

function probe(origin, direction) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...direction))
  const p = new Vector3()
  let nearest = Infinity, hit
  for (let i = 0; i < index.length; i += 3) {
    if (!ray.intersectTriangle(points[index[i]], points[index[i + 1]], points[index[i + 2]], false, p)) continue
    const d = p.distanceTo(ray.origin)
    if (d < nearest) {
      nearest = d
      hit = { x: p.x, y: p.y, z: p.z, kind: detail[3 * index[i] + 2] }
    }
  }
  return hit
}
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 40, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('1012281 mesh limits its frontage projection, and has no collapsed triangles', () => {
  assert.ok(index.length <= 36000)
  for (const p of points) assert.ok(p.z < 2.61 && p.y > -0.7)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9)
  }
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

test('West 19th Street: two different lights on the right and separate ground entrances', () => {
  const photo = spec.sources[0], fit = spec.fit
  const check = projection(photo.controlsPx, fit.frontWidth, fit.controlHeight)
  check(0, 6.55, ...photo.marksPx.leftBelt)
  check(fit.frontWidth, 6.55, ...photo.marksPx.rightBelt)
  check(0, 21.62, ...photo.marksPx.leftCoping)
  check(fit.frontWidth, 21.62, ...photo.marksPx.rightCoping)
  for (const key of ['topLight', 'lowerLight']) {
    const [l, b, r, t] = fit[key]
    const corners = [[l, t], [r, t], [r, b], [l, b]]
    corners.forEach((pt, j) => check(...pt, ...photo.marksPx[key][j]))
  }
  for (const [opening, marks] of [[fit.portal, 'portalHead'], [fit.smallDoor, 'rightDoorHead']]) {
    const [l, , r, t] = opening
    check(l, t, ...photo.marksPx[marks][0])
    check(r, t, ...photo.marksPx[marks][1])
  }
  for (const [j, [l, , , t]] of fit.upperPanels.entries()) check(l, t, ...photo.marksPx.panelHeads[j])
  near(front(12.24, 12.04).z, -0.416)
  near(front(13.11, 16.94).z, -0.38)
  near(front(13.11, 15.2).z, -0.26)
  near(front(13.22, 1.61).z, -0.344)
  near(front(5.81, 1.336).z, -0.353)
  near(front(8.03, 3.21).z, 0.207)
  near(front(8.03, 1.251).z, -0.354)
})

test('West 19th Street: recessed brick panels, lozenges and projecting cornice', () => {
  near(front(2.8, 11).z, -0.18)
  near(front(4.2, 11).z, 0)
  near(front(5.78, 8.212).z, -0.18)
  near(front(5.78 + 0.16675, 8.212 + 0.21525).z, -0.135)
  near(front(5.6, 21.81).z, 0.305)
  near(front(11.054, 9.084).z, 2.39)
})

test('West 19th Street: cross fall with three isolated raised volumes and a higher central parapet', () => {
  near(top(4, 12).y, 22.18942)
  near(top(10, 12).y, 21.73996)
  near(top(1.5, 4).y, 24.98)
  near(top(12, 2).y, 24.505)
  near(top(12, 25).y, 24.59)
  near(top(7.7, 0.2).y, 23.67)
  near(top(1.9, 0.2).y, 23.2)
  assert.equal(top(8, 28.5), undefined)
})

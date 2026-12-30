import test from 'node:test'
import assert from 'node:assert/strict'
import { packMatchedRing, rotatedPoints, assertTriangleAreas, meshProbe } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Matrix3, Vector3 } from 'three'
import { decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1008823.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const { position, index, detail } = packMatchedRing(match, feature, 1008823)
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

test('1008823 mesh limits its frontage projection, and has no collapsed triangles', () => {
  assert.ok(index.length < 36000)
  for (const p of points) assert.ok(p.z < 1.2 && p.y > -0.7)
  assertTriangleAreas(points, index, 1e-9)
})

test('Washington Place and Greene: corner groups and detached sash planes', () => {
  const photo = spec.sources[0], { washington, greene, sills, cornice } = spec.fit
  const check = projection(photo.washingtonPx, 30.1307, cornice)
  check(washington[5], sills[2], 65, 399)
  check(washington[9], sills[1], 176, 414)
  check(washington[11], sills[6], 245, 125)
  const side = projection(photo.greenePx, 31.38, cornice)
  side(greene[0], sills[0], 288, 478)
  side(greene[3], sills[2], 356, 378)
  side(greene[5], sills[5], 397, 287)
  for (const x of washington) near(front(x, 14.2).z, -0.27)
  for (const d of greene) {
    const q = probe([33, 14.2, -d], [-1, 0, 0])
    assert.ok(q.kind > 9 && Math.abs(q.x - (30.13 + 0.0086 * d - 0.27)) < 0.01)
  }
  near(front(26.5, 38.96).z, -0.27)
  near(front(20, 4.2).z, 0.31)
  near(front(29.73, 17).z, 0.36)
})

test('Brown Building: double setback, high interior and main roof', () => {
  near(top(10, 1).y, 41.22)
  near(top(29, 15).y, 41.22)
  near(top(10, 12).y, 43.89)
  near(top(10, 19).y, 50.93)
})

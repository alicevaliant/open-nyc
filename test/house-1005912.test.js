import test from 'node:test'
import assert from 'node:assert/strict'
import { packMatchedRing, rotatedPoints, assertTriangleAreas, meshProbe } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Matrix3, Vector3 } from 'three'
import { decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1005912.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const { position, index, detail } = packMatchedRing(match, feature, 1005912)
const points = rotatedPoints(position, spec.ring)

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 40, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('1005912 mesh limits its frontage projection, and has no collapsed triangles', () => {
  assert.ok(index.length <= 36000)
  for (const p of points) assert.ok(p.z < 2.61 && p.y > -0.7)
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

test('East 10th: staggered tower openings and the pointed arches register on the 2011 wall', () => {
  const photo = spec.sources[0]
  const project = projection(photo.controlsPx, 4.25, spec.fit.controlHeight)
  const names = ['base top', 'low top', 'mid top', 'upper top', 'high top']
  for (const [i,[x,y,t]] of spec.fit.lancets.entries()) {
    project(x - 7.315, t, ...photo.marksPx[names[i]])
    near(front(x, y+0.35).z, -0.23)
    near(front(18.81-x, y+0.35).z, 0)
  }
  project(5.14-7.315, 5.15, ...photo.marksPx['lower crown'])
  project(5.14-7.315, 10.38, ...photo.marksPx['middle crown'])
  project(15.53-7.315, 8.21, ...photo.marksPx['porch peak'])
  near(front(15.65, 1.94).z, -0.31)
  near(front(24.61, 10.32).z, -0.63)
  near(top(15.41,-0.61).y,0.75)
  near(top(15.41,-1.34).y,0.45)
})

test('St. Nicholas has a steep pyramidal cap, two distinct plateaus and a transverse ridge', () => {
  near(top(9.44, 2.31).y, 33.74)
  near(top(14, 8).y, 15.8)
  near(top(5, 10).y, 18.67)
  near(top(24.85, 7).y, 19.366)
  near(top(22.85, 7).y, 16.446)
})

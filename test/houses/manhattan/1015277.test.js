import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseTile, rotatedPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { Ray, Vector3 } from 'three'
import { Batch, features } from '../../../src/tiles.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/1015277.json' with { type: 'json' }

const tile = loadHouseTile('4824-6157')
const match = studiesFor('4824,6157')
const parts = []
for (const f of features(tile.building)) {
  if (![2833537640, 2586461490, 18605670].includes(f.id)) continue
  for (const ring of f.loadGeometry()) {
    const draw = match(f, [ring], 1015277)
    if (!draw) continue
    assert.equal(f.id, 2833537640)
    assert.equal(match(f, [ring], 0), undefined)
    parts.push(draw)
  }
}
assert.equal(parts.length, 1)
const batch = new Batch()
parts[0](batch)
const { index, position, detail } = batch.pack()
const points = rotatedPoints(position, spec.ring)

function first(origin, direction) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...direction))
  const p = new Vector3()
  let near = Infinity, hit
  for (let i = 0; i < index.length; i += 3) {
    if (!ray.intersectTriangle(points[index[i]], points[index[i+1]], points[index[i+2]], false, p)) continue
    const d = ray.origin.distanceTo(p)
    if (d < near) { near = d; hit = p.clone() }
  }
  return hit
}
const close = (a, b) => assert.ok(Math.abs(a-b) < 0.002, `${a} vs ${b}`)

test('1015277 single tower: central and northeast raised patches, lower rear deck', () => {
  assert.ok(index.length <= 36000)
  assertTriangleAreas(points, index, 1e-9)
  const height = (x,d) => first([x,100,-d],[0,-1,0]).y
  close(height(1.3,8), 87.9)
  close(height(4,23), 87.9)
  close(height(4,41), 85.1)
  assert.equal(first([4,100,-53],[0,-1,0]), undefined)
})

test('1015277 silver fins project past thin divisions and align with the photographed crossings', () => {
  const face = (x,y) => first([x,y,1],[0,0,-1])
  close(face(1.92,7).z, 0.075)
  close(face(1.25,7).z, 0.035)
  close(face(4,7).z, 0)
  const [a,b,c,d,e,f,g,h,k] = spec.fit.projection
  for (const [x,y,u,v] of [[3.02,4.15,175,500],[3.02,8.8,173,412],[5.29,16.28,205,316]]) {
    const p = face(x,y)
    close(p.z, 0.19)
    const w = g*p.x + h*p.y + 1
    const dx = (a*p.x + b*p.y + c)/w - 165, dy = (d*p.x + e*p.y + f)/w - 314
    const scale = 1 + k*(dx*dx + dy*dy)/100000
    assert.ok(Math.hypot(165 + dx*scale - u, 314 + dy*scale - v) < 6)
  }
})

const probe = meshProbe(points, index, detail)
const face = (x, y) => probe([x, y, 1], [0, 0, -1])

test('1015277 lobby: warm full-height glass behind four bright blades, between two narrow end lights', () => {
  for (const x of [1.7, 3.6, 6.3]) {
    for (const y of [0.35, 1.6, 2.9, 3.8]) close(face(x, y).kind, 9.25)
    close(face(x, 1.6).z, 0.021)
    // The transom has an underside, not a floating stripe above the glass.
    close(probe([x, 3, 0.032], [0, 1, 0]).y, 3.06)
  }
  for (const x of spec.fit.seams) close(face(x, 1.6).z, 0.19)
  for (const x of [0.4, 7.9]) close(face(x, 1.6).kind, 9.375)
})

test('1015277 north crown: dark strip is set back with lined ends and head', () => {
  close(face(0.3, 84).z, 0)
  close(face(4, 84).z, -0.155)
  close(face(4, 85.4).z, 0)
  close(probe([4, 84, -0.08], [-1, 0, 0]).x, 0.62)
  close(probe([4, 84, -0.08], [0, 1, 0]).y, spec.fit.rim - 1.11)
})

test('1015277 no repeated triangles in packed sections', () => {
  const triangles = new Set()
  for (let i = 0; i < index.length; i += 3) {
    const vertices = []
    for (let j = i; j < i + 3; j++) {
      const offset = 3 * index[j]
      vertices.push(position.subarray(offset, offset + 3).join(','))
    }
    triangles.add(vertices.sort().join('/'))
  }
  assert.equal(triangles.size, index.length / 3)
})

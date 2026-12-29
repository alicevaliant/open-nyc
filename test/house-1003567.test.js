import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1003567.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1003567))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1003567)(m)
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
const top = (x, d) => probe([x, 48, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('1003567 mesh limits its frontage projection, and has no collapsed triangles', () => {
  assert.ok(index.length < 36000)
  for (const p of points) assert.ok(p.z < 0.51 && p.y > -0.7)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9)
  }
})

const east = (d, y) => probe([34, y, -d], [-1, 0, 0])

test('St. Teresa: Henry lancets are cut through the wall, with a separate sash and sill', () => {
  for (const x of spec.fit.henryAxes) {
    near(front(x, 6.17).z, -0.296)
    assert.equal(front(x, 6.17).kind, 9.375)
    near(front(x + 2.51 / 6, 6.17).z, -0.124)
    near(front(x, 2.22).z, 0.204)
    assert.ok(front(x + 0.87, 11.28).z >= -0.001)
  }
})

test('St. Teresa: Rutgers tower stands proud of the gable, with clock, belfry and deep portals', () => {
  near(east(10.92, 2.41).x, 29.12)
  near(east(11.13, 10.24).x, 29.394)
  near(east(10.92, 24.92).x, 29.923)
  near(east(10.62, 24.92).x, 29.86)
  near(east(11.21, 29.16).x, 29.394)
  near(east(10.92, 35.83).x, 29.782)
  assert.ok(east(4.55, 1.43).x < 27.25)
  assert.ok(east(4.55, 8.11).x < 27.57)
  assert.ok(east(16.89, 2.43).x > 27.58)
})

test('St. Teresa: two slopes, exposed ridge, tower cap and cross', () => {
  for (const x of [3, 11, 21]) {
    near(top(x, 3).y, 13.380829 - 0.008595 * x + 0.752961 * 3)
    near(top(x, 18).y, 29.508607 + 0.003486 * x - 0.758775 * 18)
    near(top(x, 10.66838 + 0.00799 * x).y, 21.413705 - 0.002578 * x)
  }
  near(top(25.82, 12).y, 35.705)
  near(top(29.69, 8.1).y, 37.085)
  near(top(26.67, 10.95).y, 43.8)
})

test('St. Teresa: projected Henry tips, gable openings, tower sills and clock centres', () => {
  const [a, b, eye, yaw, pitch, roll, cx, cy, f] = spec.fit.camera
  for (const [x, d, h, u, v] of spec.sources[0].marks) {
    const forward = (a - x) * Math.cos(yaw) + (d - b) * Math.sin(yaw)
    const right = (x - a) * Math.sin(yaw) + (d - b) * Math.cos(yaw)
    const up = (h - eye) * Math.cos(pitch) - forward * Math.sin(pitch)
    const scale = f / (forward * Math.cos(pitch) + (h - eye) * Math.sin(pitch))
    const px = cx + (right * Math.cos(roll) - up * Math.sin(roll)) * scale
    const py = cy - (right * Math.sin(roll) + up * Math.cos(roll)) * scale
    assert.ok(Math.hypot(px - u, py - v) < 7, `missed ${u},${v}`)
  }
})

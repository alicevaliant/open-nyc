import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/4193437.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 4193437))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 4193437)(m)
const { position, index, detail } = m.pack()
const [a, b] = spec.ring
const angle = Math.atan2(b[1] - a[1], b[0] - a[0])
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
  points.push(new Vector3(x, position[i + 1] + 0.73, z).applyAxisAngle(new Vector3(0, 1, 0), angle))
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

test('4193437: finite, non-degenerate packed triangles under the study budget', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})

test('Resurrection: check packed rake, glazing and spire marks against the oblique view', () => {
  const { camera, focal, rotation } = spec.fit
  for (const [x, y, d, u, v] of spec.sources[0].controls) {
    const point = points.find(p => Math.hypot(p.x - x, p.y - y, p.z + d) < 0.002)
    assert.ok(point, `missing mesh corner at ${x}, ${y}, ${d}`)
    const [a, b, c] = rotation.map(([i, j, k]) =>
      i * (point.x - camera[0]) + j * (point.y - camera[1]) + k * (-point.z - camera[2]))
    assert.ok(Math.hypot(480 + focal * a / c - u, 320 - focal * b / c - v) < 6, `${u},${v}`)
  }
})

test('Resurrection: paired gable lights and triple lower group, separated doors and bevel', () => {
  for (const x of [4.41, 5.83]) assert.equal(front(x, 7.13).kind, 9.375)
  for (const x of [4.71, 5.36, 6.01]) assert.equal(front(x, 1.66).kind, 9.375)
  for (const x of [2.48, 8.25]) near(top(x, -0.39).y, 0.12)
  assert.ok(front(11.51, 1).z < -0.9)
  near(front(15.13, 2).z, -11.035)
  for (let j = 1; j <= 8; j++) {
    const d = 10.62 - (j - 0.5) * 0.27
    near(probe([15, 2, -d], [0, -1, 0]).y, 0.17 - 0.168 * j)
  }
})

test('Resurrection: ridge drift, crossing, spire and separate lower rear levels', () => {
  near(top(5.131, 10).y, 12.014)
  near(top(4.853, 30).y, 12.014)
  near(top(10, 21.74).y, 9.86)
  near(top(14.95, 15.46).y, 19.54)
  near(top(17, 22.52).y, 3.835)
  near(top(17, 37.53).y, 3.36)
  assert.equal(top(15, 7), undefined)
})

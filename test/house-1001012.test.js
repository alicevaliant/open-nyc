import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1001012.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1001012))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1001012)(m)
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
const top = (x, d) => probe([x, 70, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('1001012 production match has a bounded, nondegenerate mesh', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    assert.ok(new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]]).getArea() > 1e-9)
  }
})

test('Pine and William: fitted corners and arch limits survive mesh packing', () => {
  const { pine, pineControls, william, williamControls } = spec.fit
  function check(matrix, controls, tolerance, side) {
    const u = spec.ring.at(-1), dx = u[0] - a[0], dz = u[1] - a[1]
    const rotation = Math.atan2(dz, dx) - angle
    for (const [x, y, i, j] of controls) {
      const p = points.find(p => {
        const h = side ? p.x * Math.cos(rotation) + p.z * Math.sin(rotation) : p.x
        return Math.hypot(h - x, p.y - y) < 0.001
      })
      assert.ok(p, `missing ${x}, ${y}`)
      const h = side ? p.x * Math.cos(rotation) + p.z * Math.sin(rotation) : p.x
      const [r, s, w] = matrix.map(([a, b, c]) => a * h + b * p.y + c)
      assert.ok(Math.hypot(r / w - i, s / w - j) < tolerance)
    }
  }
  check(pine, pineControls, 5, false)
  check(william, williamControls, 1.7, true)
})

test('Pine: canopy, column shafts, actual door recess and leaded window', () => {
  near(front(8, 2).z, -0.91)
  near(front(8, 4.72).z, 1.13)
  assert.ok(front(6.89, 1.5).z > 0.65)
  near(front(8.12, 8.14).z, -0.94)
  assert.equal(front(8.12, 8.14).kind, 9.375)
  assert.ok(front(8.44, 22.2).z > -0.4)
})

test('William Street: aisle decks, both gable slopes and the taller rear block', () => {
  near(top(1, 11).y, 12.915)
  near(top(4, 10).y, 19.98)
  near(top(8.44, 11).y, 21.5175)
  near(top(11, 13).y, 20.7569)
  near(top(15.3, 10).y, 12.915)
  near(top(5.4, 29).y, 25.595)
  near(top(2, 29).y, 23.835)
  assert.equal(top(19, 18), undefined)
})

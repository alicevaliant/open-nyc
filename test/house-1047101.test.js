import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1047101.js'
import spec from '../surveys/1047101.json' with { type: 'json' }

const m = new Batch()
draw(m, spec)
const { position, detail, index } = m.pack()
const a = spec.ring[0], b = spec.ring[1]
const dx = b[0] - a[0], dz = b[1] - a[1], length = Math.hypot(dx, dz)
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
  points.push(new Vector3((x * dx + z * dz) / length, position[i + 1] + 0.68, (z * dx - x * dz) / length))
}
function cast(origin, direction) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...direction)), p = new Vector3()
  let distance = Infinity, hit
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, p)) continue
    const d = ray.origin.distanceTo(p)
    if (d < distance) {
      hit = { h: p.y, z: p.z, kind: detail[a * 3 + 2] }
      distance = d
    }
  }
  return hit
}
const roof = (x, d) => cast([x, 80, -d], [0, -1, 0])
const front = (x, h) => cast([x, h, 2], [0, 0, -1])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('1120 Fifth Avenue: finite nondegenerate packed faces', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 36000)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `face ${i / 3}`)
  }
})

test('Fifth Avenue: setback wings, tall rear group and the open courts', () => {
  for (const [x, d, y] of [[2, 8, 46.37], [18, 7, 49.85], [14, 20, 49.85],
    [39, 18, 49.85], [19, 16, 57.9], [16, 11, 52.78], [33, 8, 52.53]]) near(roof(x, d).h, y)
  assert.equal(roof(4, 14), undefined)
  assert.equal(roof(29, 21), undefined)
})

test('Fifth Avenue: dark attic slots, cornice and stacked recessed lights', () => {
  for (const x of [2.55, 14.72, 24.72, 34.41, 43.82]) {
    near(front(x, 44.68).z, -0.139)
    near(front(x, 43.32).z, 0.779)
    near(front(x, 14.36).z, 0.392)
    for (const y of [6.4, 9.22, 12.4, 16.55, 19.57, 22.9, 25.96, 29.2, 32.42, 35.54, 38.86, 41.6]) {
      const p = front(x, y)
      assert.equal(p.kind, 9.375)
      near(p.z, -0.203)
    }
  }
  near(front(39.17, 3).z, 0.01)
})

test('East 93rd: openings return around the corner but stop at the crop', () => {
  const side = (d) => cast([48, 16.38, -d], [-1, 0, 0])
  for (const d of [2.15, 4.93, 7.8, 10.58]) assert.equal(side(d).kind, 9.375)
  assert.equal(side(13.36).kind, 0)
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1047074.js'
import spec from '../surveys/1047074.json' with { type: 'json' }

const m = new Batch()
draw(m, spec)
const { position, detail, index } = m.pack()
const [a, b] = spec.ring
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
const roof = (x, d) => cast([x, 90, -d], [0, -1, 0])
const front = (x, h) => cast([x, h, 2], [0, 0, -1])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('1160 Park Avenue: finite nondegenerate packed faces', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 36000)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `face ${i / 3}`)
  }
})

test('1160 Park: different ranks of deeply recessed lights on each side of the corner', () => {
  for (const x of [2.25, 5.7, 7.84, 11.46, 16.88, 22.2, 27.35, 32.33, 35.61, 37.26, 41.25]) {
    for (const h of [5.49, 12.17, 25.31, 44.85]) {
      const hit = front(x + 0.19, h)
      near(hit.z, -0.22)
      assert.equal(hit.kind, 9.375)
    }
  }
  const side = spec.ring[2], u = (side[0] - b[0]) * TILE / 4096, v = (side[1] - b[1]) * TILE / 4096
  const w = Math.hypot(u, v), start = length * TILE / 4096
  const along = (u * dx + v * dz) / (w * length), out = (v * dx - u * dz) / (w * length)
  for (const x of [3.1, 7.71, 11.43, 13, 15.14, 17.31, 19.46, 20.97, 24.02, 28.91]) {
    const t = x + 0.19
    const hit = cast([start + t * along - out, 25.31, t * out + along], [out, 0, -along])
    assert.equal(hit.kind, 9.375)
  }
  near(front(14, 10.61).z, 0.37)
  near(front(14, 48).z, 0.66)
  near(front(2.25, 40.65).z, 0.368)
})

test('1160 Park: keep the court open between laser-measured wings', () => {
  for (const [x, d, h] of [[11, 6, 50.58], [8, 19, 50.6], [36, 18, 50.61],
    [11, 13, 53.54], [33, 17, 53.31], [26, 26, 60.94], [31, 27, 47.1], [21, 2, 49.72]])
    near(roof(x, d).h, h)
  assert.equal(roof(21, 21), undefined)
  assert.equal(roof(2, 22), undefined)
  assert.equal(roof(15, 29), undefined)
})

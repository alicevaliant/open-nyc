import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1024793.js'
import spec from '../surveys/1024793.json' with { type: 'json' }

const mesh = new Batch()
draw(mesh, spec)
const { position, index, detail } = mesh.pack()
// Recover the study frame from packed city vertices. Positive z is into the lot.
const [[a, b], [c, d]] = spec.ring, span = Math.hypot(c - a, d - b)
const u = (c - a) / span, v = (d - b) / span, points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - (a * TILE) / 4096, z = position[i + 2] - (b * TILE) / 4096
  points.push(new Vector3(u * x + v * z, position[i + 1] + 0.68, v * x - u * z))
}

function probe(origin, direction) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...direction))
  const p = new Vector3()
  let hit, distance = Infinity
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, p)) continue
    const d = ray.origin.distanceTo(p)
    if (d < distance) {
      hit = { depth: p.z, height: p.y, kind: detail[a * 3 + 2] }
      distance = d
    }
  }
  return hit
}
const front = (x, h) => probe([x, h, -3], [0, 0, 1])
const top = (x, d) => probe([x, 80, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('Broadway: two stepped lips, roof wings, centre and tall rear housing', () => {
  for (const [x, d, y] of [[4, 10, 39.06], [32, 10, 39.06], [13, 4, 42.7],
    [18, 24, 51.79], [18, 29, 49.28], [26, 31, 46.34]]) {
    const hit = top(x, d)
    near(hit.height, y)
    assert.equal(hit.kind, 5)
  }
  near(top(2, 0.3).height, 40.6)
  near(top(11, 0.3).height, 43.74)
  near(top(19, 0.3).height, 45.29)
  assert.equal(top(36, 29), undefined)
})

test('Broadway and West 49th: seven levels of pairs with deeper central three', () => {
  const side = (x, y) => {
    const d = 34.025 - x
    return probe([0.041 * d - 2.997, y, 0.99915 * d + 0.123], [0.99915, 0, -0.041])
  }
  for (const y of [15.37, 26.38, 37.39]) {
    for (const x of [2.09, 3.61, 35.7]) near(front(x, y).depth, 0.225)
    for (const x of [14.18, 18.18, 23.7]) near(front(x, y).depth, 0.325)
    near(front(18.94, y).depth, 0)
    for (const x of [4.17, 11.91, 18.12, 31.75]) assert.equal(side(x, y).kind, 9.375)
    assert.equal(side(17.27, y).kind, 0)
  }
  near(front(3.86, 2.9).depth, 0)
  const glassCorners = points.filter(({ y }, i) => y > 13 && detail[i * 3 + 2] === 9.375)
  assert.equal(glassCorners.length, 4 * 2 * (9 + 7) * 7)
})

test('1619 Broadway: packed faces stay finite, clear of the shop plane and within budget', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length / 3 <= 12000)
  for (const { y, z } of points) {
    assert.ok(y >= -0.651 && y <= 51.8)
    if (y < 4.3) assert.ok(z > -0.001)
  }
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-6)
  }
})

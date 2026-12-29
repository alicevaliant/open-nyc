import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1080841.js'
import spec from '../surveys/1080841.json' with { type: 'json' }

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
const front = (x, h) => probe([x, h, -5], [0, 0, 1])
const top = (x, d) => probe([x, 40, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('222 West 45th: low street roof, raised rear and lower west return', () => {
  for (const [x, d, h] of [[8, 5, 15.305], [16, 15, 18.415], [6, 19, 21.105],
    [13, 23, 24.295], [30, 12, 6.32], [10, 2, 15.305], [12, -2.5, 4.005]]) near(top(x, d).height, h)
  assert.equal(top(30, 2), undefined)
  assert.equal(top(12, -4.1), undefined)
})

test('three deep arches below the frieze; flanking cases and suspended canopy', () => {
  for (const x of [11.05, 15.58, 20.11]) {
    near(front(x, 5.8).depth, 0.64)
    near(front(x, 7.84).depth, -0.19)
    near(front(x, 8.06).depth, 0)
    near(front(x, 3.83).depth, -3.87)
  }
  for (const x of [6.45, 24.73]) assert.equal(front(x, 2.78).kind, 9.375)
  near(front(15.58, 13.4).depth, -0.44)
})

test('the alley corner turns into a second entrance below an oval light', () => {
  const u = Math.sin(0.73), v = Math.cos(0.73)
  function corner(y) {
    const hit = probe([2.55 - 9 * u, y, 4.5 - 9 * v], [u, 0, v])
    return { ...hit, projection: (4.5 - hit.depth) / v - 4.5 }
  }
  near(corner(8).projection, -0.004)
  near(corner(3).projection, 3.25)
  near(corner(13.34).projection, 0.31)
  near(corner(16.6).projection, 0.816)
})

test('street canopy clears the sidewalk; triangles remain finite and nondegenerate', () => {
  assert.ok(index.length < 12000 * 3)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (const {x, y, z} of points) {
    assert.ok(y >= -0.651 && y < 24.3)
    if (y < 2.4) assert.ok(z > -0.7 && x > -2.5)
  }
  for (let i = 0; i < index.length; i += 3) {
    const triangle = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(triangle.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})

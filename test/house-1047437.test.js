import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1047437.js'
import spec from '../surveys/1047437.json' with { type: 'json' }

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
const top = (x, d) => probe([x, 40, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('12 East 96th: deep stepped roof and narrowing rear wing', () => {
  for (const [x, d, h] of [[3, 0.5, 18.36], [2, 1.7, 21.02], [2, 3.1, 22.65],
    [4, 4.6, 22.09], [4, 5.6, 26.17], [4, 7.2, 25.13], [3, 17, 28.16], [6, 29, 28.16]]) {
    near(top(x, d).height, h)
    assert.equal(top(x, d).kind, 5)
  }
  assert.equal(top(2, 28), undefined)
})

test('street entrance: inset double gate and transom, projecting plaque, balcony and upper sash', () => {
  near(front(1.305, 1.36).depth, 0.766)
  near(front(1.59, 2.42).depth, 0.175)
  near(front(2.63, 1.89).depth, -0.063)
  near(front(3.17, 2.03).depth, 0.178)
  near(front(1.46, 3.93).depth, -0.787)
  near(front(1.69, 5.27).depth, 0.17)
  assert.equal(front(1.69, 5.27).kind, 9.375)
})

test('the packed study has finite, nondegenerate triangles within the tile budget', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const triangle = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(triangle.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1019827.js'
import spec from '../surveys/1019827.json' with { type: 'json' }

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

test('223 East 25th: high box at left, deck valley and sharp rear drop', () => {
  for (const [x, d, y] of [[1.7, 4, 17.71], [3, 4, 13.974], [2, 20.5, 13.248],
    [1, 25, 13.545], [4, 27, 4.96], [-0.2, 28, 4.96]]) {
    const hit = top(x, d)
    near(hit.height, y)
    assert.equal(hit.kind, 5)
  }
  assert.equal(top(7, 28), undefined)
  assert.equal(top(4, 29.1), undefined)
})

test('carriage leaf, colored transoms, two escape landings and round-headed upper lights', () => {
  near(front(4.29, 1.83).depth, 0.29)
  for (const x of [1.24, 3.84, 5.77]) near(front(x, 3.81).depth, 0.264)
  near(front(4.78, 4.98).depth, -0.98)
  near(front(1.67, 9.41).depth, -0.98)
  near(front(5.73, 9.41).depth, -0.092)
  for (const x of [1.93, 3.855, 5.73]) {
    const hit = front(x - 0.09, 12.35)
    near(hit.depth, 0.19)
    assert.equal(hit.kind, 9.375)
    near(front(x - 0.44, 12.32).depth, -0.05)
  }
})

test('low trim stays close to the wall; the packed model has no collapsed faces', () => {
  for (const { x, y, z } of points) {
    assert.ok(y >= -0.651 && y <= 17.711 && z >= -1.021 && z <= 28.968)
    assert.ok(x >= -0.395 && x <= 7.3)
    if (y < 2.4) assert.ok(z >= -0.13)
  }
  for (let i = 0; i < index.length; i += 3) {
    const triangle = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(triangle.getArea() > 1e-9)
  }
})

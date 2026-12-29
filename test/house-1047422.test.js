import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1047422.js'
import spec from '../surveys/1047422.json' with { type: 'json' }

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

test('7 East 95th: garden ledge, full rear bar and taller rear roof box', () => {
  for (const [x, d, h] of [[0.85, 6, 11.96], [2.36, 6, 21.99], [6.23, 6, 21.67],
    [-6.4, 19, 21.67], [6.23, 24, 24.89], [7.5, 27.6, 21.67]]) {
    const hit = top(x, d)
    near(hit.height, h)
    assert.equal(hit.kind, 5)
  }
  assert.equal(top(-5, 12), undefined)
  assert.equal(top(-10, 20), undefined)
  near(top(-10, 17).height, 21.67)
})

test('fanlight, shadowed lower sills and varying depth through the upper arcade', () => {
  near(front(1.63, 2.6).depth, 0.369)
  near(front(1.67, 4.68).depth, 0.42)
  near(front(0.93, 4.85).depth, -0.137)
  for (const x of [4.44, 7.88]) {
    near(front(x, 2.01).depth, -0.214)
    near(front(x, 2.58).depth, 0.25)
  }
  for (const x of [1.36, 4.28, 7.38]) {
    const light = front(x + 0.15, 8.55)
    near(light.depth, 0.23)
    assert.equal(light.kind, 9.375)
    near(front(x, 6.72).depth, -0.27)
  }
})

test('the west gallery and the oculus row above it lie in different planes', () => {
  const side = (u, h) => probe([-4, h, (16.224 - u) * 0.99982], [1, 0, 0])
  for (const x of [2.32, 5.43, 8.37, 11.52, 14.54])
    assert.equal(side(x + 0.12, 8.49).kind, 9.375)
  for (const x of [8.12, 10.05, 11.93, 13.76]) assert.equal(side(x, 15.09).kind, 9.375)
  assert.equal(side(8.77, 15.09).kind, 0)
  for (const { x, y, z } of points) {
    assert.ok(x >= -10.42 && x <= 9.321 && y >= -0.651 && y <= 24.891 && z <= 28.355)
    if (y < 2.4) assert.ok(z >= -0.22)
  }
  for (let i = 0; i < index.length; i += 3) {
    const triangle = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(triangle.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})

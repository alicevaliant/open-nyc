import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1009540.js'
import spec from '../surveys/1009540.json' with { type: 'json' }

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

test('Ascension: the bell tower has four high finials above the nave, aisles and low wing', () => {
  near(top(3, 3).height, 27.78)
  for (const x of [0.37, 6.3]) for (const d of [0.45, 6.68]) near(top(x, d).height, 34.18)
  for (const [x, d, y] of [[3.4, 25, 17.74], [8, 18, 16.62], [-5, 16, 10.68], [12, 11, 10.71], [17, 26, 3.69]]) {
    const hit = top(x, d)
    assert.ok(Math.abs(hit.height - y) < 0.02)
    assert.equal(hit.kind, 5)
  }
  assert.equal(top(17, 9), undefined)
})

test('Fifth Avenue: triple lights beneath the louvres; seven clerestory bays on West 10th', () => {
  for (const x of [1.76, 3.36, 4.92]) assert.equal(front(x, 9.23).kind, 9.375)
  assert.equal(front(3.37, 12.55).kind, 9.375)
  assert.notEqual(front(1.76, 12.55).kind, 9.375)
  for (const x of [1.9, 2.86, 3.82, 4.78]) near(front(x, 18.67).depth, -0.02)
  for (const d of [9.36, 13.74, 18.06, 22.46, 26.81, 31.15, 35.32]) {
    const side = probe([-10, 13.11, d], [1, 0, 0])
    assert.equal(side.kind, 9.375)
  }
})

test('packed study is finite and fits the illustrated budget without collapsed triangles', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 12000 * 3)
  for (let i = 0; i < index.length; i += 3) {
    const triangle = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(triangle.getArea() > 1e-9)
  }
})

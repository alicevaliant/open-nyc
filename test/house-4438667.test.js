import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { draw } from '../src/house-4438667.js'
import spec from '../surveys/4438667.json' with { type: 'json' }

const mesh = new Batch()
draw(mesh, spec)
const { position, index, detail } = mesh.pack()
const points = []
const [[u, v], [s, t]] = spec.ring
const dx = s - u, dz = t - v, span = Math.hypot(dx, dz)
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - u * TILE / 4096, z = position[i + 2] - v * TILE / 4096
  points.push(new Vector3((dx * x + dz * z) / span, position[i + 1] + 1.78, (dz * x - dx * z) / span))
}

function hit(x, y, z, direction) {
  const ray = new Ray(new Vector3(x, y, z), new Vector3(...direction))
  const p = new Vector3()
  let first, nearest = Infinity
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, p)) continue
    const distance = p.distanceTo(ray.origin)
    if (distance >= nearest) continue
    nearest = distance
    first = { x: p.x, y: p.y, d: p.z, kind: detail[a * 3 + 2] }
  }
  return first
}
const top = (x, d) => hit(x, 20, d, [0, -1, 0])
const front = (x, h) => hit(x, h, -7, [0, 0, 1])
const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 0.04, `${actual} vs ${expected}`)

test('King Manor Museum: bounded packed mesh without degenerate triangles', () => {
  assert.ok(index.length < 36000 && position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9)
  }
})

test('King Manor: gambrel knees, ridge stacks and offset rear peaks', () => {
  for (const [d, y] of [[1, 9.24], [3.743, 11.895], [5.855, 12.702], [7.952, 11.895], [11, 8.924]]) {
    close(top(9.5, d).y, y)
  }
  for (const x of [3.7, 15.72]) close(top(x, 5.85).y, 14.59)
  close(top(16.35, 16).y, 6.97)
  close(top(19.17, 27).y, 4.83)
  close(top(19.64, 32.64).y, 7.8)
  assert.equal(top(14, 31), undefined)
})

test('King Manor: recessed six-over-six bays and the four-column entry', () => {
  for (const x of [2.6, 5.71, 9.89, 14, 17.79]) {
    assert.equal(front(x, 5.6).kind, 9.375)
    close(front(x, 5.6).d, 0.116)
    assert.ok(front(x - 0.79, 5.6).d < -0.08)
  }
  for (const x of [2.6, 5.71, 14, 17.79]) assert.equal(front(x, 2).kind, 9.375)
  for (const x of [6.52, 8.52, 11.42, 13.31]) assert.ok(front(x, 2).d < -2.44)
  assert.ok(front(9.89, 2).d > -0.1)
  close(top(10, -2.2).y, 4.261)
  for (const [d, y] of [[-3.15, 0.133], [-2.88, 0.266], [-2.55, 0.399]]) close(hit(10, 1, d, [0, -1, 0]).y, y)
})

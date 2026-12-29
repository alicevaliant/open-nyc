import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1036488.js'
import spec from '../surveys/1036488.json' with { type: 'json' }

const mesh = new Batch()
draw(mesh, spec)
const { position, index, detail } = mesh.pack()
const [a, b] = spec.ring
const dx = b[0] - a[0], dz = b[1] - a[1], span = Math.hypot(dx, dz)
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a[0] * TILE / 4096
  const z = position[i + 2] - a[1] * TILE / 4096
  points.push(new Vector3((dx*x + dz*z)/span, position[i + 1] + 0.68, (dz*x - dx*z)/span))
}

function hit(origin, direction) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...direction))
  const p = new Vector3()
  let result, distance = Infinity
  for (let i = 0; i < index.length; i += 3) {
    const u = index[i], v = index[i + 1], w = index[i + 2]
    if (!ray.intersectTriangle(points[u], points[v], points[w], false, p)) continue
    const d = ray.origin.distanceTo(p)
    if (d >= distance) continue
    distance = d
    result = { depth: p.z, height: p.y, kind: detail[u * 3 + 2] }
  }
  return result
}
const front = (x, h) => hit([x, h, -5], [0, 0, 1])
const top = (x, d) => hit([x, 45, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.004, `${a} not near ${b}`)

test('Central Synagogue: finite nondegenerate packed mesh inside the study budget', () => {
  assert.ok(index.length > 0 && index.length <= 3 * 12000)
  assert.ok(position.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9)
  }
})

test('Lexington: high twin lanterns and a steep nave above lower sheds', () => {
  for (const x of [7.49, 21.88]) {
    assert.ok(top(x, 0.82).height > 35.3)
    near(top(x + 2.53, 0.82).height, 28.39)
    assert.equal(front(x + 0.18, 12.1).kind, 9.375)
    near(front(x + 0.18, 12.1).depth, -1.44)
  }
  for (const [x, d, h] of [[2, 19, 2.39], [5, 21, 14.75], [10, 22, 21.117],
    [14.91, 16, 24.3], [15, 11.8, 25.96], [24, 21, 15.011], [15, 39, 19.46]]) {
    near(top(x, d).height, h)
  }
})

test('central rose, entry stairs, upper corner lights and clear walk', () => {
  near(front(14.69, 14.17).depth, -0.13)
  for (const x of [2.52, 11.62, 14.69, 17.76, 26.85]) near(top(x, -1.8).height, 0.214)
  assert.equal(front(26.64, 12.19).kind, 9.375)
  assert.ok(points.every(p => p.y > 2 || p.z > -2.01))
})

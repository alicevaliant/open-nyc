import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1076762.js'
import spec from '../surveys/1076762.json' with { type: 'json' }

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

test('524 Fort Washington: taper, recesses and high return behind the avenue parapet', () => {
  near(top(4, 0.18).height, 12.38)
  for (const [x, d] of [[3, 1], [8.1, 13], [2, 22], [-2, 25]]) {
    const hit = top(x, d)
    near(hit.height, 11.533 - 0.00421 * d)
    assert.equal(hit.kind, 5)
  }
  near(top(-9, 26.4).height, 14.5)
  for (const [x, d] of [[-8, 20], [8.65, 8], [8.6, 19]]) assert.equal(top(x, d), undefined)
  assert.ok(index.length / 3 < 12000)
  for (let i = 0; i < index.length; i += 3) {
    const t = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(t.getArea() > 1e-9, `collapsed triangle ${i / 3}`)
  }
})

test('524 Fort Washington: two six-light banks, medallion, menorah and portals', () => {
  for (const y of [6.22, 9.48]) {
    for (const x of [1.79, 2.96, 4.08, 5.26, 6.41, 7.51]) {
      const pane = front(x, y)
      assert.equal(pane.kind, 9.375)
      near(pane.depth, 0.206)
    }
    near(front(4.69, y).depth, 0.042)
  }
  near(front(2.12, 2).depth, 0.34)
  near(front(7.12, 2).depth, 0.24)
  near(front(4.64, 8.4).depth, -0.15)
  for (let i = -3; i <= 3; i++) near(front(4.66 + i * 0.23, 11.9).depth, -0.065)
})

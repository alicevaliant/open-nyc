import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-3002108.js'
import spec from '../surveys/3002108.json' with { type: 'json' }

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
const top = (x, d) => probe([x, 170, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('16 Court: two lower shoulders, side wing and narrower cap; rear notch remains open', () => {
  assert.ok(index.length <= 36000)
  near(top(4, 12).height, 62.51)
  near(top(21, 2).height, 63.7)
  near(top(36, 11).height, 89.23)
  near(top(20, 17).height, 137.78)
  assert.equal(top(31, 26), undefined)
})

test('16 Court: the paired rows and gallery give way to two recessed window grids', () => {
  for (let j = 0; j < 12; j++) {
    const y = 21.6 + 3.33 * j
    assert.equal(front(7.43, y).kind, 9.375)
    near(front(8.45, y).depth, -0.16)
    assert.equal(front(9.47, y).kind, 9.375)
    assert.equal(probe([-3, y, 4], [1, 0, 0]).kind, 9.375)
  }
  assert.equal(front(5.4, 62.1).kind, 9.375)
  near(front(17.62, 70.64).depth, 4.337)
  near(front(19.89, 92.53).depth, 6.437)
})

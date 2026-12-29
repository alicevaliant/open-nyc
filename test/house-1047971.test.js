import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1047971.js'
import spec from '../surveys/1047971.json' with { type: 'json' }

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
const top = (x, d) => probe([x, 65, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('1049 Park: pierced five-bay field and projecting entrance', () => {
  assert.ok(index.length < 3 * 12000)
  for (const x of [3.34, 7.82, 12.35, 16.88, 21.36]) {
    for (const y of [10.6, 16.5, 23, 29, 32, 35.3, 38.5]) {
      const glass = front(x + 0.32, y)
      near(glass.depth, 0.21)
      assert.equal(glass.kind, 9.375)
      near(front(x, y).depth, 0.235)
    }
  }
  near(front(12.73, 1.7).depth, 0.515)
  near(front(12.35, 2.78).depth, -3.25)
  near(front(12.35, 6.59).depth, -0.38)
  near(front(11.7, 15.75).depth, 0)
  near(front(14.57, 38).depth, -0.125)
})

test('the two roof levels and mechanical core do not bridge the side court', () => {
  near(top(2, 1.5).height, 40.75)
  near(top(3, 4.5).height, 43.76)
  near(top(12, 19).height, 43.76)
  near(top(9, 12).height, 47.03)
  near(top(12, 15).height, 49.7)
  near(top(2, 21).height, 40.75)
  assert.equal(top(22, 12), undefined)
  assert.equal(top(24, 12), undefined)
})

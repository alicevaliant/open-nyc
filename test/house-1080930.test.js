import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1080930.js'
import spec from '../surveys/1080930.json' with { type: 'json' }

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

test('4 West 93rd: setback, low connector and jogs retained', () => {
  assert.ok(index.length <= 36000)
  for (const [x, d, h] of [[4, 2, 22.28], [10, 2, 18.3], [10, 10, 22.28],
    [19, 27, 11.72], [6, 36, 11.72], [5, 42, 25.14], [12, 58, 22.07]]) near(top(x, d).height, h)
  assert.equal(top(19, 34), undefined)
  assert.equal(top(13.8, 46), undefined)
  near(top(13.8, 57).height, 22.07)
})

test('round piers in front of the screen; oculus and divided lights', () => {
  for (const x of [2.3, 5.6]) near(front(x, 2).depth, 0.235)
  near(front(3.93, 2).depth, 2)
  near(front(4.1, 4.92).kind, 9.375)
  near(front(2, 4.92).depth, -0.13)
  near(front(9, 1.2).depth, 0.2)
  near(front(9.98, 1.2).depth, 0.17)
  near(front(10.3, 8).depth, 0.2)
  near(top(4, -0.24).height, 0.46 * 2 / 3)
  assert.equal(top(4, -0.8), undefined)
})

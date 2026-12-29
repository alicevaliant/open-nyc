import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1022552.js'
import spec from '../surveys/1022552.json' with { type: 'json' }

const mesh = new Batch()
draw(mesh, spec)
const { position, index, detail } = mesh.pack()
// Recover the study frame from packed city vertices. Positive z is into the lot.
const [[a, b], [c, d]] = spec.ring, span = Math.hypot(c - a, d - b)
const u = (c - a) / span, v = (d - b) / span, points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - (a * TILE) / 4096, z = position[i + 2] - (b * TILE) / 4096
  points.push(new Vector3(u * x + v * z, position[i + 1] + 0.9, v * x - u * z))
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
const front = (x, h) => probe([x, h, -9], [0, 0, 1])
const top = (x, d) => probe([x, 40, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('Asser Levy: tall pitched hall behind two shoulders and low rear returns', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (const [x, d, y] of [[12.03, 17, 12.65], [17.03, 24, 15.125], [22.03, 31, 12.65],
    [16.9, 35.8, 24.48], [30, 32, 6.3], [11, 40, 9.5], [20, 6, 9.77]]) {
    const hit = top(x, d)
    near(hit.height, y)
    assert.equal(hit.kind, 5)
  }
  for (const x of [1.34, 32.7]) {
    near(top(x, 19.18).height, 11.35)
    near(top(x + 2, 19.18).height, 10.49)
  }
  assert.equal(top(31, 38), undefined)
})

test('Twin grilles behind the masonry and paired flights above the promenade', () => {
  for (const x of [8.55, 24.68]) {
    near(front(x+2.01, 5.3).depth, 1.17)
    assert.ok(front(x+2.01, 5.3).kind > 9.125)
    near(front(x+2.23, 7.37).depth, 0.72)
    near(top(x, -3.4).height, 1.14)
    near(top(x, -5.2).height, 1.14*4/7)
    near(top(x, -1.09).height, 1.14+1.2*4/7)
  }
  assert.ok(front(2.65, 6.4).depth < -1)
})

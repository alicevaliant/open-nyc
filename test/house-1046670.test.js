import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1046670.js'
import spec from '../surveys/1046670.json' with { type: 'json' }

const batch = new Batch()
draw(batch, spec)
const { position, index, detail } = batch.pack()
const [[x, z], [X, Z]] = spec.ring
const w = Math.hypot(X - x, Z - z), u = (X - x) / w, v = (Z - z) / w
const points = []
for (let i = 0; i < position.length; i += 3) {
  const a = position[i] - x * TILE / 4096, b = position[i + 2] - z * TILE / 4096
  points.push(new Vector3(a * u + b * v, position[i + 1] + 0.68, b * u - a * v))
}
function hit(origin, direction) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...direction))
  const p = new Vector3()
  let result, distance = Infinity
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, p)) continue
    const d = p.distanceTo(ray.origin)
    if (d < distance) {
      result = { z: p.z, h: p.y, kind: detail[3 * a + 2] }
      distance = d
    }
  }
  return result
}
const front = (x, y) => hit([x, y, 6], [0, 0, -1])
const top = (x, d) => hit([x, 65, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('944 Park Avenue: cutaway rear, two measured terraces and compact tapered peak', () => {
  assert.ok(index.length <= 36000 && position.every(Number.isFinite))
  near(top(8, 2).h, 47.29)
  near(top(8, 6).h, 50.71)
  near(top(8, 15).h, 53.98)
  near(top(8, 22).h, 47.29)
  assert.equal(top(2, 16), undefined)
  near(top(14.15, 21.48).h, 61.17)
  near(top(15, 21.48).h, 60.6)
})

test('Park elevation: paired and triple sash stacks, fluting and arched canopy', () => {
  for (const h of [4.46, 16.15, 44.17]) {
    for (const x of [1.74, 3.52, 5.61, 7.19, 8.8, 10.87, 12.5, 14.16]) {
      assert.equal(front(x, h + 0.43).kind, 9.375)
      near(front(x, h).z, 0.13)
    }
  }
  near(front(4.69, 8.2).z, 0.43)
  near(front(4.58, 16.14).z, 0.39)
  near(front(8.69, 2.55).z, 3.8)
  near(top(8.69, -2).h, 2.78)
})

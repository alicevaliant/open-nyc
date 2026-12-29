import assert from 'node:assert/strict'
import test from 'node:test'
import { Ray, Vector3 } from 'three'
import { Batch } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { draw } from '../src/house-3001917.js'
import spec from '../surveys/3001917.json' with { type: 'json' }

const batch = new Batch()
draw(batch, spec)
const { position, index, detail } = batch.pack()
const points = []
const dx = 41, dz = 16, span = Math.hypot(dx, dz)
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - 2054 * TILE / 4096, z = position[i + 2] - 4591 * TILE / 4096
  points.push(new Vector3((dx * x + dz * z) / span, position[i + 1] + 0.68, (dz * x - dx * z) / span))
}

function hit(origin, direction) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...direction))
  const at = new Vector3()
  let nearest = Infinity, result
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, at)) continue
    const dist = ray.origin.distanceTo(at)
    if (dist < nearest) {
      nearest = dist
      result = { h: at.y, d: at.z, kind: detail[3 * a + 2] }
    }
  }
  return result
}
const roof = (x, d) => hit([x, 60, d], [0, -1, 0])?.h
const face = (x, h) => hit([x, h, -8], [0, 0, 1])
const near = (v, h) => assert.ok(Math.abs(v - h) < 0.015, `${v} != ${h}`)

test('50 Monroe: two 34 m pinnacles outside shell, steep low east roof and three rear levels', () => {
  assert.ok(index.length <= 36000 && position.every(Number.isFinite))
  near(roof(5.8, -1.46), 34.23)
  near(roof(13.6, -1.39), 34.18)
  near(roof(9.44, 10), 20.258)
  near(roof(3.44, 10), 15.442)
  near(roof(15.44, 10), 15.389)
  near(roof(24.063, 10), 8.866)
  near(roof(26.063, 10), 5.332)
  near(roof(6, 28), 7.09)
  near(roof(23, 28), 13.5)
  near(roof(33, 28), 6.67)
  assert.equal(roof(25, 2), undefined)
  assert.equal(roof(33, 24), undefined)
})

test('50 Monroe: the Pierrepont gable carries the high light and longer stair', () => {
  for (const [x, head, recess] of [[2.68, 11.52, -0.16], [9.77, 17.04, -0.83], [16.64, 11.52, -0.16]]) {
    const p = face(x + 0.056, head - 0.21)
    assert.equal(p.kind, 9.375)
    near(p.d, recess)
    assert.equal(face(x, head + 0.39).kind, 0)
  }
  near(roof(9.77, -1.46), 1.121)
  near(roof(9.77, -3.16), 0.169)
  assert.equal(roof(2.68, -2.3), undefined)
  assert.equal(roof(9.77, -3.6), undefined)
})

import assert from 'node:assert/strict'
import test from 'node:test'
import { Ray, Vector3 } from 'three'
import { Batch } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { draw } from '../src/house-1024728.js'
import spec from '../surveys/1024728.json' with { type: 'json' }

const batch = new Batch()
draw(batch, spec)
const { position, index, detail } = batch.pack()
const points = []
const dx = -68, dz = -39, span = Math.hypot(dx, dz)
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - 3250 * TILE / 4096, z = position[i + 2] + 11102 * TILE / 4096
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

test('226 West 46th: clipped roof slopes, adjacent stage and rear step', () => {
  assert.ok(index.length <= 36000 && position.every(Number.isFinite))
  near(roof(9, 7), 17.574)
  near(roof(10, 16), 20.064)
  near(roof(19, 25), 17.32)
  near(roof(5, 15), 22.33)
  near(roof(31, 7), 22.09)
  near(roof(30, 16), 24.73)
  near(roof(17, 29), 8.1)
  assert.equal(roof(17, 32), undefined)
})

test('226 West 46th: three open arches behind six piers and a scalloped lower canopy', () => {
  for (const x of [1.68, 5.07, 10.49, 15.87, 21.2, 24.47]) {
    near(roof(x+0.06, 0.36), 16.19)
    assert.ok(face(x, 7.45).d < 0.1)
  }
  for (const x of [7.82, 13.11, 18.31]) {
    near(face(x+0.35, 10.4).d, 2.52)
    assert.ok(face(x, 11.82).d < 0.1)
    assert.ok(face(x+0.08, 9.42).d < 0.7)
  }
  near(roof(7.865, -2.98), 4.67)
  near(roof(10.56, -2.98), 4.24)
  assert.equal(roof(10.56, -3.24), undefined)
  assert.equal(face(7.01, 1.8).kind, 9.375)
})

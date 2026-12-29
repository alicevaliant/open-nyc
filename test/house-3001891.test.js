import assert from 'node:assert/strict'
import test from 'node:test'
import { Ray, Vector3 } from 'three'
import { Batch } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { draw } from '../src/house-3001891.js'
import spec from '../surveys/3001891.json' with { type: 'json' }

const batch = new Batch()
draw(batch, spec)
const { position, index, detail } = batch.pack()
const points = []
const dx = -16, dz = 43, span = Math.hypot(dx, dz)
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - 2002 * TILE / 4096, z = position[i + 2] - 4194 * TILE / 4096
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

test('125 Henry: shallow nave behind the raised gable, separate belfry and spire', () => {
  assert.ok(position.every(Number.isFinite) && index.length <= 36000)
  near(roof(2.4, 2.6), 20.74)
  near(roof(19.09, 1.5), 21.6)
  near(roof(11.41, 16), 14.28)
  near(roof(4.5, 16), 12.57)
  near(roof(18.4, 16), 12.52)
  assert.equal(roof(0.6, 9), undefined)
})

test('125 Henry: three recessed doors and flights below three distinct lancets', () => {
  for (const x of [8.49, 11.76, 14.98]) {
    near(face(x + 0.42, 2.52).d, 0.411)
    near(roof(x, -0.6), 1.05)
    near(roof(x, -1.99), 0.183)
    assert.equal(roof(x, -2.3), undefined)
  }
  for (const [x, head] of [[8.36, 11.47], [11.78, 12.84], [15.25, 11.47], [19.18, 11.38]]) {
    assert.equal(face(x + 0.012, head - 0.17).kind, 9.375)
    assert.equal(face(x + 0.012, head + 0.21).kind, 0)
  }
})

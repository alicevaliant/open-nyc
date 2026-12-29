import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { draw } from '../src/house-4112345.js'
import spec from '../surveys/4112345.json' with { type: 'json' }

const mesh = new Batch()
draw(mesh, spec)
const { position, index, detail } = mesh.pack()
const points = []
// Local wall coordinates in metres, positive z into the building.
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - (32373 * TILE) / 4096
  const z = position[i + 2] - (-12090 * TILE) / 4096
  const span = Math.hypot(-44, 15)
  points.push(new Vector3((-44 * x + 15 * z) / span, position[i + 1] + 0.68, (15 * x - -44 * z) / span))
}

function hit(x, y, z, direction) {
  const ray = new Ray(new Vector3(x, y, z), new Vector3(...direction))
  const p = new Vector3()
  let first, nearest = Infinity
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, p)) continue
    const distance = p.distanceTo(ray.origin)
    if (distance >= nearest) continue
    nearest = distance
    first = { x: p.x, y: p.y, d: p.z, kind: detail[a * 3 + 2] }
  }
  return first
}
const front = (x, y) => hit(x, y, -1, [0, 0, 1])
const top = (x, d, y = 20) => hit(x, y, d, [0, -1, 0])
const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 0.002, `${actual} vs ${expected}`)

test('Meeting house: unequal hip pitches and separate low west and rear caps', () => {
  for (const [x, d, h] of [[9, 7.525, 12.764], [9, 1.101, 7.35], [9, 14.117, 7.35], [5, 7, 11.57], [14, 7, 11.67], [20.4, 5, 4.52], [10, 16, 4.02]]) {
    const sample = top(x, d)
    assert.equal(sample.kind, 5)
    assert.ok(Math.abs(sample.y - h) < 0.035)
  }
  assert.equal(top(20.6, 10), undefined)
  assert.equal(top(10, 0), undefined)
})

test('Northern Boulevard: the upper singles flank three pairs; lower sashes are offset', () => {
  for (const x of [2.48, 5.49, 6.14, 9.16, 9.84, 13.04, 13.7, 16.64]) {
    const hit = front(x, 5.86)
    assert.equal(hit.kind, 9.375)
    close(hit.d, 1.105)
  }
  for (const [x, h] of [[11.94, 3.12], [12.51, 3.12], [16.14, 2.11]]) close(front(x, h).d, 1.105)
  assert.ok(front(17.33, 5.86).d < 0.94, 'open right shutter')
  assert.ok(front(9.48, 5.86).d < 1, 'central mullion')
  assert.ok(front(9.2, 2).d < 1.02, 'blind lower wall')
})

test('Meeting house: packed mesh stays finite and clear of the boulevard', () => {
  assert.ok(index.length / 3 < 8900)
  for (const { x, y, z } of points) {
    assert.ok(x > -0.54 && x < 21.7 && y > -1 && y < 12.77 && z > 0.37 && z < 16.62)
  }
  for (let i = 0; i < index.length; i += 3) {
    const t = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(t.getArea() > 1e-9)
  }
})

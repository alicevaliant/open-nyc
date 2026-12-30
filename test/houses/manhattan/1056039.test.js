import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Vector3, Triangle } from 'three'
import { TILE, ORIGIN } from '../../../src/geo.js'
import { Batch } from '../../../src/tiles.js'
import { studiesFor } from '../../../src/study.js'
import { draw } from '../../../src/houses/manhattan/1056039.js'
import spec from '../../../surveys/1056039.json' with { type: 'json' }

const m = new Batch()
draw(m, spec)
const { position, index, detail } = m.pack()
const [[a, b], [c, d]] = spec.ring
const span = Math.hypot(c - a, d - b), u = (c - a) / span, v = (d - b) / span
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a * TILE / 4096, z = position[i + 2] - b * TILE / 4096
  points.push(new Vector3(u * x + v * z, position[i + 1] + 0.68, u * z - v * x))
}
function first(origin, direction) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...direction)), hit = new Vector3()
  let best = Infinity, result
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, hit)) continue
    const distance = hit.distanceTo(ray.origin)
    if (distance < best) {
      best = distance
      result = { y: hit.y, z: hit.z, kind: detail[3 * a + 2] }
    }
  }
  return result
}
const top = (x, depth) => first([x, 32, -depth], [0, -1, 0])
const front = (x, y) => first([x, y, 10], [0, 0, -1])
const close = (a, b) => assert.ok(Math.abs(a - b) < 0.004, `${a} vs ${b}`)

test('Notre Dame: clipped pyramid above separate arms and low back wing', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 36000)
  for (let i = 0; i < index.length; i += 3)
    assert.ok(new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]]).getArea() > 1e-9)
  close(top(7.59, 19.3).y, 25.96)
  close(top(12.59, 14.6).y, 23.61)
  close(top(7.7, 5).y, 18.51)
  close(top(-6, 19.13).y, 18.44)
  close(top(19, 39).y, 7.5)
  assert.equal(top(11, 46), undefined)
})

test('Notre Dame: suppress only the exact 25 m buffered duplicate in Illustrated', () => {
  const { tile, feature, ring, bin } = spec.clip
  const select = studiesFor(tile.join(','))
  const points = ring.map(([x, z]) => ({ x: x - (tile[0] - ORIGIN[0]) * 4096, y: z - (tile[1] - ORIGIN[1]) * 4096 }))
  // Tile 4826/6154 starts at the last surveyed vertex and winds clockwise.
  const rings = [[...points.toReversed(), points.at(-1)]]
  const f = { id: feature, extent: 4096, properties: { render_height: 25, render_min_height: 0 } }
  const layer = new Batch()
  select(f, rings, bin)(layer)
  assert.equal(layer.indices.length, 0)
  assert.equal(select(f, rings, bin + 1), undefined)
  assert.equal(select({ ...f, id: spec.feature }, rings, bin), undefined)
  f.properties.render_height++
  assert.equal(select(f, rings, bin), undefined)
  f.properties.render_height--
  points[1].x++
  assert.equal(select(f, rings, bin), undefined)
})

test('Notre Dame: freestanding shafts and raised central doorway below cross', () => {
  for (const x of [0.72, 5.18, 10.61, 14.91]) {
    assert.ok(front(x, 6).z > 0.38)
    assert.ok(front(x, 11.97).z > 0.53)
  }
  for (const x of [3.19, 12.95]) {
    close(front(x + 0.4, 2.9).z, -1.07)
    close(front(x, 6.2).z, -1.2)
    close(front(x, 9.0).z, -1.06)
  }
  assert.equal(front(7.54, 4.9).kind, 9.375)
  assert.equal(front(8.13, 5).kind, 9.25)
  close(top(7.8, 0).y, 20.35)
  close(top(7.42, 0).y, 19.97)
})

import assert from 'node:assert/strict'
import test from 'node:test'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-3045224.js'
import spec from '../surveys/3045224.json' with { type: 'json' }

const m = new Batch()
draw(m, spec)
const { position, index, detail } = m.pack()
const points = []
// Independently recover the frontage plane and positive inward depth in metres.
const ux = 32, uz = -5, span = Math.hypot(ux, uz)
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - 13598 * TILE / 4096, z = position[i + 2] - 6790 * TILE / 4096
  points.push(new Vector3((ux * x + uz * z) / span, position[i + 1] + 0.68, (uz * x - ux * z) / span))
}
function probe(origin, direction) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...direction))
  const hit = new Vector3()
  let result, best = Infinity
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, hit)) continue
    const distance = hit.distanceTo(ray.origin)
    if (distance >= best) continue
    best = distance
    result = { x: hit.x, h: hit.y, d: hit.z, kind: detail[a * 3 + 2] }
  }
  return result
}
const front = (x, h) => probe([x, h, -8], [0, 0, 1])
const top = (x, d) => probe([x, 35, d], [0, -1, 0])
const close = (v, expected) => assert.ok(Math.abs(v - expected) < 0.003, `${v} vs ${expected}`)

test('767 Putnam: steep nave between stepped-back lower roofs and the taller screen', () => {
  close(top(7.542, 10).h, 18.324)
  close(top(2, 10).h, 15.128)
  close(top(12, 10).h, 15.723)
  for (const [x, h] of [[2, 8.88], [8, 12.88], [13, 8.75]]) close(top(x, 26).h, h)
  close(top(7.33, -0.1).h, 20.77)
  close(top(0.4, -0.1).h, 18.08)
  assert.equal(top(7, 28.05), undefined)
})

test('Putnam: recessed triple round heads, grille bars, medallion, stair and sidewalk clearance', () => {
  for (const x of [5.12, 7.33, 9.54]) {
    const pane = front(x + 0.15, 12.04)
    assert.equal(pane.kind, 9.375)
    close(pane.d, 0.14)
    close(front(x + 0.64, 12.31).d, -0.18)
  }
  close(front(7.33, 6.6).d, -0.57)
  close(front(7.38, 2.8).d, -0.2)
  for (let i = 0; i < 10; i++) close(top(7.33, -2 - 0.224 * i).h, 1.758 - i * 0.1745)
  assert.equal(top(7.33, -4.33), undefined)
  assert.ok(index.length / 3 < 12000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const t = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(t.getArea() > 1e-8)
  }
})

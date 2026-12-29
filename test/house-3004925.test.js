import assert from 'node:assert/strict'
import test from 'node:test'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-3004925.js'
import spec from '../surveys/3004925.json' with { type: 'json' }

const m = new Batch()
draw(m, spec)
const { position, index, detail } = m.pack()
const points = []
// Independently recover the frontage plane and positive inward depth in metres.
const ux = 12, uz = -34, span = Math.hypot(ux, uz)
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - 965 * TILE / 4096, z = position[i + 2] - 7996 * TILE / 4096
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
const front = (x, h) => probe([x, h, -6], [0, 0, 1])
const top = (x, d) => probe([x, 19, d], [0, -1, 0])
const close = (v, expected) => assert.ok(Math.abs(v - expected) < 0.003, `${v} vs ${expected}`)

test('440 Clinton: hipped roof falls on four sides, two high stacks at the Carroll end', () => {
  for (const [x, d, h] of [[6, 2, 14.837], [7.626, 9, 15.678], [6, 16, 14.798], [1.08, 11, 14.716], [14, 9, 14.871]]) {
    const p = top(x, d)
    close(p.h, h)
    assert.equal(p.kind, 5)
  }
  close(top(15.1, 4).h, 15.95)
  close(top(15.1, 13).h, 16)
  assert.equal(top(8, 17.34), undefined)
})

test('rank of three short lights, tall middle sashes, lower shutters flanking deep entry', () => {
  for (const x of [3.55, 8.22, 12.83]) {
    for (const h of x === 8.22 ? [6.99, 11.24] : [2.77, 6.99, 11.24]) {
      const p = front(x, h)
      assert.equal(p.kind, 9.375)
      close(p.d, x === 8.22 ? 0.013 : 0.203)
    }
  }
  for (const x of [2.3, 4.8, 11.6, 14]) {
    assert.ok(front(x, 3.6).d < -0.06)
    assert.ok(front(x, 7.6).d >= -0.02)
  }
  close(front(8.68, 3.2).d, 0.831)
  close(front(6.9, 4).d, -0.425)
  close(front(8.22, 5.83).d, -0.67)
  close(front(8, 14.5).d, -0.65)
})

test('flight rises between the ironwork; no triangles across mapped footway', () => {
  for (let i = 0; i < 10; i++) close(probe([8.22, 2, -2.34 + 0.217 * i], [0, -1, 0]).h, (i + 1) * 0.176)
  assert.ok(index.length / 3 < 9000)
  for (const p of points) assert.ok(p.z > -2.61 && p.z < 17.33 && p.x > -0.04 && p.x < 16.46)
  for (let i = 0; i < index.length; i += 3) {
    const t = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(t.getArea() > 1e-8)
  }
})

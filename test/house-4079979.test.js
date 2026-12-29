import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { draw } from '../src/house-4079979.js'
import spec from '../surveys/4079979.json' with { type: 'json' }

const batch = new Batch()
draw(batch, spec)
const { position, index, detail } = batch.pack()
const [[ax, az], [bx, bz]] = spec.ring
const span = Math.hypot(bx - ax, bz - az)
const u = (bx - ax) / span, v = (bz - az) / span
const pts = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - ax * TILE / 4096, z = position[i+2] - az * TILE / 4096
  pts.push(new Vector3(x * u + z * v, position[i+1] + 0.68, x * v - z * u))
}

function hit(origin, direction) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...direction))
  const p = new Vector3()
  let first, nearest = Infinity
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i+1], c = index[i+2]
    if (!ray.intersectTriangle(pts[a], pts[b], pts[c], false, p)) continue
    const dist = p.distanceTo(ray.origin)
    if (dist < nearest) {
      nearest = dist
      first = { d: p.z, h: p.y, kind: detail[a * 3 + 2] }
    }
  }
  return first
}
const front = (x, y) => hit([x, y, -6], [0, 0, 1])
const top = (x, d) => hit([x, 90, d], [0, -1, 0])
const close = (a, b) => assert.ok(Math.abs(a - b) < 0.01, `${a} vs ${b}`)

test('119-17 Union Turnpike: packed mesh is finite within the individual budget', () => {
  assert.ok(index.length <= 36000)
  assert.ok(position.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const t = new Triangle(pts[index[i]], pts[index[i + 1]], pts[index[i + 2]])
    assert.ok(t.getArea() > 1e-9)
  }
})

test('Union Turnpike: distinct school and hall ridges, rear wings and open courts', () => {
  for (const [x, d, h] of [
    [10, 4.91, 8.15], [11, 1.5, 6.687], [50, 9.1, 13.13], [50, 2, 10.432],
    [-7, 5, 8.43], [-5, 21, 7.66], [4, 24, 8.28], [18, 18, 7.26],
  ]) {
    const sample = top(x, d)
    assert.equal(sample.kind, x > 9 && d < 12 ? 0 : 5)
    close(sample.h, h)
  }
  assert.equal(top(11, 18), undefined)
  assert.equal(top(26, 20), undefined)
})

test('Ten tall sash in two recesses, radial glass and open lantern', () => {
  for (const x of [7.34,9.24,10.32,11.67,13.18,19.84,21.36,22.72,23.93,25.64]) {
    const sample = front(x, 3.67)
    assert.equal(sample.kind, 9.375, `${x}`)
    assert.ok(sample.d > 0.54)
  }
  assert.ok(front(16.68,4.57).d < -0.42)
  close(top(16.55,4.72).h,10.14)
  assert.equal(front(16.55,9.19),undefined)
})

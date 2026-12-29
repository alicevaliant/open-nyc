import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Vector3, Triangle } from 'three'
import { Batch } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { draw } from '../src/house-4168474.js'
import spec from '../surveys/4168474.json' with { type: 'json' }

const batch = new Batch()
draw(batch, spec)
const { position, index, detail } = batch.pack()
const points = []
const dx = 18, dz = 31, length = Math.hypot(dx, dz)
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - 47263 * TILE / 4096, z = position[i + 2] + 14506 * TILE / 4096
  points.push(new Vector3((dx * x + dz * z) / length, position[i + 1] + 0.68, (dz * x - dx * z) / length))
}

function hit(x, y, d, toward) {
  const ray = new Ray(new Vector3(x, y, d), new Vector3(...toward))
  const p = new Vector3()
  let near = Infinity, result
  for (let i = 0; i < index.length; i += 3) {
    const [a, b, c] = index.subarray(i, i + 3)
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, p)) continue
    const t = p.distanceTo(ray.origin)
    if (t >= near) continue
    near = t
    result = { x: p.x, y: p.y, d: p.z, kind: detail[a * 3 + 2] }
  }
  return result
}
const top = (x, d, y = 18) => hit(x, y, d, [0, -1, 0])
const front = (x, y) => hit(x, y, -5, [0, 0, 1])
const close = (value, expected) => assert.ok(Math.abs(value - expected) < 0.002, `${value} v ${expected}`)

test('Allen-Beville House: hipped roof, arched center, four chimneys and veranda levels', () => {
  close(top(6.8, 3).y, 10.38 + (11.219 - 10.38) * (3 - 1.88) / 6.09)
  close(top(7.295, 8).y, 13.044)
  for (const [x, d, y] of [[0.22, 5.2, 12.51], [0.24, 11.27, 12.48], [14.26, 5.48, 12.32], [14.31, 11.22, 12.58]]) {
    close(top(x, d).y, y)
  }
  for (const [x, d] of [[2, 1], [10, 15], [15.7, 5]]) {
    const roof = top(x, d)
    assert.equal(roof.kind, 5)
    close(roof.y, 4.85)
  }
})

test('five shuttered sash bays, five attic pairs, three side bays and deep entrance', () => {
  for (const x of [1.61, 4.58, 7.53, 10.38, 13.24]) {
    for (const y of [6.42, 9.57]) {
      assert.ok(front(x, y).kind > 9.125)
      close(front(x, y).d, 2.422)
    }
    assert.ok(front(x + 0.507, 6.42).d < 2.19)
  }
  for (const d of [4.3, 8.96, 13.06]) {
    const side = hit(-0.45, 7.2, d, [1, 0, 0])
    assert.ok(side.kind > 9.125)
    close(side.x, 0.202)
  }
  close(front(7.45, 2.67).d, 2.536)
  close(top(7.45, 0.65, 3).y, 1.366)
  for (let i = 0; i < 7; i++) close(top(7.45, -0.14 - i * 0.28, 3).y, (7 - i) * 1.366 / 8 + 0.008)
  close(top(7.45, -2.21, 2).y, 0)
})

test('both street approaches stay clear and all triangles have positive area', () => {
  assert.ok(index.length / 3 < 12000)
  for (const { x, y, z } of points) {
    assert.ok(y > -1.36 && y < 13.06 && x > -4.71 && x < 19.46 && z > -10.05 && z < 19.56)
    if (x < -3 || z < -2.48 || x > 16.5 || z > 16.32) assert.ok(y < -1.3)
  }
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9)
  }
})

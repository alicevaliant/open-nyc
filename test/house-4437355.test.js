import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Vector3, Triangle } from 'three'
import { Batch } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { draw } from '../src/house-4437355.js'
import spec from '../surveys/4437355.json' with { type: 'json' }

const batch = new Batch()
draw(batch, spec)
const { position, index, detail } = batch.pack()
const points = []
const dx = -14, dz = 6, length = Math.hypot(dx, dz)
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - 28137 * TILE / 4096, z = position[i + 2] + 6949 * TILE / 4096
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

test('54th Avenue: roof falls to rear below the gable and rooftop star', () => {
  for (const d of [2, 10, 19]) {
    const roof = top(3.3, d)
    close(roof.y, 10.236 - 0.06146 * d)
    assert.equal(roof.kind, 5)
  }
  assert.ok(top(3.4, 0.21).y > 11)
  assert.ok(points.some(p => p.y > 11.69))
  assert.equal(top(0.21, 19), undefined)
})

test('arched sash, rose light and lower lancets stand behind the cream sills', () => {
  for (const x of [0.947, 2.467, 3.447, 4.427, 5.947]) {
    const glass = front(x, 6.2)
    assert.ok(glass.kind > 9.125)
    close(glass.d, -0.042)
    assert.ok(front(x, 5.76).d < -0.14)
  }
  for (const x of [1.277, 5.617]) assert.ok(front(x, 4.62).kind > 9.125)
  close(front(3.46, 7.95).d, -0.135)
  assert.ok(hit(-2, 6.2, 3.1, [1, 0, 0]).kind > 9.125)
})

test('both stair runs reach the landing and stop before the sidewalk', () => {
  for (const s of [-1, 1]) {
    for (let i = 0; i < 11; i++) {
      const x = 3.447 + s * (3.407 - 2.175 * (i + 0.5) / 11)
      close(top(x, -2.12).y, 1.994 * (i + 1) / 11)
    }
  }
  close(top(3.447, -2.12).y, 1.994)
  close(top(3.447, -0.9).y, 2.34)
  assert.ok(points.every(p => p.z > -3))
})

test('Corona synagogue trim is finite, nondegenerate and within budget', () => {
  assert.ok(index.length / 3 < 12000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9)
  }
})

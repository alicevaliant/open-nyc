import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1034200.js'
import spec from '../surveys/1034200.json' with { type: 'json' }

const m = new Batch()
draw(m, spec)
const { position, detail, index } = m.pack()
const [a, b] = spec.ring
const dx = b[0] - a[0], dz = b[1] - a[1], length = Math.hypot(dx, dz)
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
  points.push(new Vector3((x * dx + z * dz) / length, position[i + 1] + 0.68, (z * dx - x * dz) / length))
}
function cast(origin, direction) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...direction)), p = new Vector3()
  let distance = Infinity, hit
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, p)) continue
    const d = ray.origin.distanceTo(p)
    if (d < distance) {
      hit = { x: p.x, h: p.y, z: p.z, kind: detail[a * 3 + 2] }
      distance = d
    }
  }
  return hit
}
const roof = (x, d) => cast([x, 60, -d], [0, -1, 0])
const front = (x, h) => cast([x, h, 2], [0, 0, -1])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('510 Fifth Avenue: finite nondegenerate packed faces', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 36000)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `face ${i / 3}`)
  }
})

test('Fifth terrace wraps the raised center; higher volumes are set well back', () => {
  for (const [x, d, height] of [[3, 4, 18.79], [20, 1.1, 18.79], [21, 13, 22.69],
    [14.6, 23, 23.64], [16, 34, 27.65], [2, 34, 34.95]]) near(roof(x, d).h, height)
})

test('Fifth Avenue: ten recessed bays, three distinct upper bands and a double-height light', () => {
  const step = (length * TILE / 4096 - 0.33) / 10
  for (let j = 0; j < 10; j++) {
    const x = 0.165 + step * j
    near(front(x, 7).z, 0.176)
    near(front(x + 1.2, 7).z, -0.054)
    for (const y of [10.44, 14.39, 17.89]) near(front(x + 1.2, y).z, -0.013)
  }
  near(front(25, 9.83).z, -0.029)
})

test('West 43rd: no intrusion into the original shop slot at the base of the return', () => {
  const width = length * TILE / 4096
  const out = new Vector3(0.999956, 0, 0.007572)
  for (const x of [1.34, 2, 3.14, 4, 5.33]) {
    for (const h of [0.33, 1.6, 3.2, 4.06, 6]) {
      const p = new Vector3(width + out.z * x, h, -out.x * x).addScaledVector(out, 1)
      const hit = cast(p.toArray(), out.clone().negate().toArray())
      assert.ok(hit)
      const depth = (hit.x - p.x + out.x) / out.x
      if (h < 4.2) assert.ok(depth < -0.026, `slot obstructed at ${x}, ${h}`)
      if (x === 3.14 && h === 6) assert.ok(depth > 0.13)
    }
  }
})

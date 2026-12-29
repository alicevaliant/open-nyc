import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1056719.js'
import spec from '../surveys/1056719.json' with { type: 'json' }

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
      hit = { h: p.y, z: p.z, kind: detail[a * 3 + 2] }
      distance = d
    }
  }
  return hit
}
const roof = (x, d) => cast([x, 60, -d], [0, -1, 0])
const front = (x, h) => cast([x, h, 2], [0, 0, -1])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('550 Cathedral Parkway: finite nondegenerate packed faces', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length < 36000)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `face ${i / 3}`)
  }
})

test('550 Cathedral Parkway: outer deck, pitched drum, rear wall and one low wing', () => {
  for (const [x,d,h] of [[2,7,13.1],[11.5,9.7,15.69],[11.5,5.7,15.142],[14,13.7,15.142],
    [12,0.2,15.55],[3,20.2,4.37],[4,18.5,13.1]]) near(roof(x,d).h,h)
  assert.equal(roof(11,20), undefined)
  assert.equal(roof(3,22), undefined)
  near(roof(11.61,-4.4).h,3.41)
  assert.equal(roof(11.61,-5.8), undefined)
})

test('550 Cathedral Parkway: five fanlights, four upper lights and a solid tablet', () => {
  for (const [i, x] of [3.51,8.6,11.61,14.56,19.47].entries()) {
    near(front(x+0.21,1.9).z,-0.23)
    near(front(x+0.24,3.2).z,-0.26)
    const glass = front(x+0.16,6.21)
    near(glass.z,-0.19)
    assert.equal(glass.kind,9.375)
    near(front(x+0.18,10.31).z,i ? -0.19 : 0.142)
  }
  near(front(10.08,8.83).z,0.196)
  near(front(11.57,14.1).z,0.31)
})

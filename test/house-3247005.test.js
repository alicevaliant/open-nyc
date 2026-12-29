import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-3247005.js'
import spec from '../surveys/3247005.json' with { type: 'json' }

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

test('1726 Sheepshead Bay Road: finite nondegenerate packed faces', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length < 36000)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `face ${i / 3}`)
  }
})

test('1726 Sheepshead Bay Road: skew auditorium roof, narrow shoulders and rear projection', () => {
  const axial = (x,d) => roof(0.96074764*x+0.27742382*d,0.96074764*d-0.27742382*x)
  for (const [x,d,h] of [[1.3,20,6.06],[3.8,29,13.16],[7.9,29,16.79],[15.6,29,19.47],
    [26.9,28,13.16],[30,23,3.61],[15.3,25,21.62],[10,45,20.86],[22.1,45,20.63],
    [21,51,17.18],[15,51,18.47],[16,59,7.47],[-6,40,6.06]]) near(axial(x,d).h,h)
  assert.equal(axial(-6,18), undefined)
  assert.equal(axial(20,63), undefined)
  near(roof(6,2.1).h,14.67)
  near(roof(17,2.1).h,16.01)
})

test('1726 Sheepshead Bay Road: eight lower lights, six upper and stepped crown', () => {
  for (const [i,x] of [6.11,9.57,12.57,15.68,18.81,21.98,24.83,28.14].entries()) {
    const low = front(x+0.23,6.82)
    assert.equal(low.kind,9.375)
    near(low.z,-0.21)
    const high = front(x+0.16,10.69)
    if (i === 0 || i === 7) assert.ok(high.z > 0.06)
    else near(high.z,-0.21)
  }
  for (const x of [4.36,8.06,14.17,20.31,26.14,29.47]) near(front(x,14.6).z,0.279)
  near(front(8.06,15.2).z,0.313)
  near(front(6.11,14.59).z,0.071)
  near(front(12,4.97).z,0.334)
  near(front(11.27,2.05).z,-0.56)
})

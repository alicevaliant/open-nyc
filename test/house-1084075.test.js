import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1084075.js'
import spec from '../surveys/1084075.json' with { type: 'json' }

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
const roof = (x, d) => cast([x, 40, -d], [0, -1, 0])
const front = (x, h) => cast([x, h, 2], [0, 0, -1])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('1084075: packed survey stays finite and within street mesh budget', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length > 0 && index.length <= 36000)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `face ${i / 3}`)
  }
})

test('Convent Avenue: step behind the parapet, tall fly tower, diagonal roof and rear stage', () => {
  for (const [x,d,h] of [[3.1,0.22,16.94],[5.2,1.89,15.26],[3,8,17.63],[-7,40,24.89],
    [-18,12,10.31258],[-23,32,13.42],[-15,48,19.65],[2,58,10.12]]) near(roof(x,d).h,h)
  assert.equal(roof(12,52),undefined)
  assert.equal(roof(-32,32),undefined)
})

test('Aaron Davis Hall: projecting inscription, recessed curtain wall and raised court', () => {
  near(front(5.3,14.19).z,0.009)
  for (let i=0;i<9;i++) {
    const x = (i+0.5)*1.16
    const pane = front(x,8.3)
    assert.equal(pane.kind,9.375)
    assert.ok(pane.z < -1.42 && pane.z > -1.89)
  }
  const street = (x,h) => cast([x,h,10],[0,0,-1])
  near(street(-2,2.04).z,6.54)
  near(street(-9,7.72).kind,9.375)
  near(roof(4.11,-6.08).h,0.217)
  near(roof(4.11,-2.01).h,2.604)
})

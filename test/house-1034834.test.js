import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1034834.js'
import spec from '../surveys/1034834.json' with { type: 'json' }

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

test('10 West 56th Street: finite nondegenerate packed faces', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length < 30000)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `face ${i / 3}`)
  }
})

test('10 West 56th: skew return narrows to a separate raised rear wing', () => {
  for (const [x, d, h] of [[3, 1.3, 21.4], [3, 3.52, 22.68], [4, 12, 26.25],
    [6.5, 20.5, 34.987], [6, 24.1, 25.105], [6, 27.4, 28.71]]) {
    near(roof(x, d).h, h)
    assert.equal(roof(x, d).kind, 5)
  }
  near(roof(4.58, 22.21).h, 26.25)
  assert.equal(roof(3, 23), undefined)
  assert.equal(roof(4.63, 28.4), undefined)
  assert.equal(roof(4.1, 29.1), undefined)
  assert.equal(roof(0.053, 19.2), undefined)
})

test('10 West 56th: recessed arch, deep grille, flanking lights, shaded loggia and upper ranks', () => {
  for (const [x, h] of [[1.65, 6.71], [6.51, 6.71], [2.26, 12.8], [3.97, 12.8], [6.06, 12.8],
    [2, 16.13], [3.89, 16.13], [6.35, 16.13]]) {
    assert.equal(front(x, h).kind, 9.375)
    near(front(x, h).z, -0.28)
  }
  near(front(4.41, 9.87).z, -0.41)
  near(front(4.41, 7.12).z, -0.41)
  near(front(4.145, 7.12).z, -0.304)
  assert.equal(front(5.37, 9.87).kind, 0)
  assert.ok(front(2.442, 7.12).z > 0.24)
  near(front(3.71, 15.203).z, 0.76)
  near(front(3.71, 18.19).z, 0.405)
  near(front(2.1, 2.049).z, -0.092)
  near(front(2.1, 2.084).z, -0.245)
  near(front(7.57, 2.26).z, 0.381)
  assert.equal(front(7.57, 2.26).kind, 9)
})

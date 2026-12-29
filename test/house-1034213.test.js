import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1034213.js'
import spec from '../surveys/1034213.json' with { type: 'json' }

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
const roof = (x, d) => cast([x, 80, -d], [0, -1, 0])
const front = (x, h) => cast([x, h, 3], [0, 0, -1])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('12 West 44th Street: sound packed mesh and bounded trim', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 3 * 12000)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `degenerate face ${i / 3}`)
  }
})

test('12 West 44th: six tiers of angled oriels and two triangular caps per bay', () => {
  for (const x of [3.256, 7.803, 12.35]) {
    for (const y of [12.53, 15.77, 19.01, 22.25, 25.49, 28.73]) {
      const pane = front(x, y + 0.51)
      assert.equal(pane.kind, 9.375)
      near(pane.z, 0.732)
      const side = front(x + 1.07, y + 0.51)
      assert.equal(side.kind, 9.375)
      assert.ok(side.z > 0.37 && side.z < 0.42)
    }
    near(front(x, 17.31).z, 0.9)
    near(front(x, 27.03).z, 0.9)
    near(front(x, 20.55).z, 0.763)
  }
})

test('12 West 44th: projecting cornice below steep roof, drop behind the ridge', () => {
  near(roof(6, -1.32).h, 35.13)
  near(roof(6, 0.42).h, 39.63)
  near(roof(6, 4).h, 45.6)
  near(roof(6, 8).h, 42.12)
  near(roof(6, 20).h, 47.43)
  assert.equal(roof(6, -1.8), undefined)
})

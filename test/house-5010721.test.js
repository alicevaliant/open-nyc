import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-5010721.js'
import spec from '../surveys/5010721.json' with { type: 'json' }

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
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('5010721: packed survey stays finite and within street mesh budget', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length > 0 && index.length <= 36000)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `face ${i / 3}`)
  }
})

test('Immanuel: a transverse ridge crosses the left gable; rear roofs step down', () => {
  for (const [x, d, h] of [[6, 8.2854, 13.157], [12.7072, 3, 10.858], [26.01, 4, 11.291],
    [26.095, 16, 9.338], [26, 23, 6.644], [9.428, 26, 6.875], [22, 40.578, 3.001]]) {
    const hit = roof(x, d)
    near(hit.h, h)
    assert.equal(hit.kind, 5)
  }
  assert.equal(roof(21, 29), undefined)
  assert.equal(roof(-2, 14), undefined)
  assert.equal(roof(16, 46), undefined)
})

test('Immanuel: cross, deep tower fan, triple window and approach', () => {
  const west = (x, h) => cast([x, h, 8], [0, 0, -1])
  near(west(18.19, 12.43).z, 2.42)
  near(west(18.41, 4.65).z, 1.92)
  near(west(17.27, 4.65).z, 2.31)
  near(roof(18.19, -0.33).h, 16.93)
  for (const x of [25.37, 26.3, 27.25]) {
    near(west(x, 3.44).z, 2.162)
    near(west(x + 0.28, 3.44).z, 2.15)
    assert.equal(west(x, 3.44).kind, 9.375)
  }
  near(roof(18.63, -3.04).h, 1.81)
  for (let i = 1; i <= 10; i++) near(roof(18.63, -3.38 - 0.29 * (i - 0.5)).h, 1.81 * (1 - i / 11) + 0.016)
  assert.equal(roof(18.63, -6.48), undefined)
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { draw } from '../src/house-4043494.js'
import spec from '../surveys/4043494.json' with { type: 'json' }

const mesh = new Batch()
draw(mesh, spec)
const { position, index, detail } = mesh.pack()
const points = []
// Independent frame at the 107th Street bay; z increases toward the rear.
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - (26560 * TILE) / 4096
  const z = position[i + 2] + (9992 * TILE) / 4096
  const span = Math.hypot(5, 33)
  points.push(new Vector3((-5 * x - 33 * z) / span, position[i + 1] + 0.68, (-33 * x + 5 * z) / span))
}

function hit(x, y, z, direction) {
  const ray = new Ray(new Vector3(x, y, z), new Vector3(...direction))
  const p = new Vector3()
  let first, nearest = Infinity
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, p)) continue
    const distance = p.distanceTo(ray.origin)
    if (distance >= nearest) continue
    nearest = distance
    first = { x: p.x, y: p.y, d: p.z, kind: detail[a * 3 + 2] }
  }
  return first
}
const front = (x, y) => hit(x, y, -1, [0, 0, 1])
const top = (x, d, y = 12) => hit(x, y, d, [0, -1, 0])
const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 0.002, `${actual} vs ${expected}`)

test('Armstrong House: low wing, rim, terrace and drainage folds are separate levels', () => {
  for (const [x, d, h] of [[-3, 4, 3.11], [2, 1, 5.46], [2, 4.15, 9.42], [2, 10.45, 10.23], [2, 17.1, 9.28]]) {
    const roof = top(x, d)
    assert.equal(roof.kind, 5)
    close(roof.y, h)
  }
  close(top(2, 0.07).y, 6.33)
  close(top(-3, 1.61).y, 3.43)
  assert.equal(top(-3, 10), undefined, 'clear behind the wing')
  assert.equal(top(-3, 0.75), undefined, 'recessed forecourt')
})

test('street triplet and both returns have real reveals; upper bay and cornice turn twice', () => {
  for (const x of [1.02, 1.98, 2.9]) {
    close(front(x, 3.46).d, 0.155)
    assert.ok(front(x, 3.46).kind > 9.125)
  }
  close(hit(-1, 3.55, 1, [1, 0, 0]).x, 0.155)
  for (const d of [0.94, 1.69]) close(hit(4.8, 3.54, d, [-1, 0, 0]).x, 3.765)
  close(front(1.96, 6.71).d, 1.755)
  for (const x of [0.56, 3.36]) {
    assert.ok(front(x, 6.71).kind > 9.125)
    assert.ok(front(x, 6.71).d > 2.2)
    assert.ok(front(x, 9.77).d > front(1.96, 9.77).d + 0.3)
  }
  for (const [d, y] of [[7.6, 6.51], [11.04, 6.51], [13.9, 6.51], [11.04, 8.81]]) {
    const side = hit(-1, y, d, [1, 0, 0])
    assert.equal(side.kind, 9.375)
    assert.ok(side.x > 0.15)
  }
})

test('separate recessed shop and raised house entrance, unobstructed stair centre', () => {
  close(front(-2.65, 1.4).d, 2.31)
  close(front(5.04, 2.86).d, 2.92)
  for (let i = 0; i < 12; i++) close(top(5.02, (i + 0.5) * 0.196, 3).y, (i + 1) * 0.185)
})

test('packed triangles remain nondegenerate and clear the street and detached rear structure', () => {
  assert.ok(index.length / 3 < 12000)
  for (const { x, y, z } of points) {
    assert.ok(x > -4.83 && x < 6.41 && y > -0.59 && y < 10.54 && z > -0.12 && z < 17.81)
    if (x < -0.4) {
      assert.ok(z > 1.25 && z < 8.98 && y < 3.44)
      if (z < 1.48) assert.ok(y > 2.7 && x > -2.43 && x < -1.83, 'only the triple lantern')
    }
    if (z < -0.03) assert.ok(y > 2.9)
  }
  for (let i = 0; i < index.length; i += 3) {
    const t = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(t.getArea() > 1e-9)
  }
})

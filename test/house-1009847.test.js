import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1009847.js'
import spec from '../surveys/1009847.json' with { type: 'json' }

const m = new Batch()
draw(m, spec)
const { position, detail, index } = m.pack()
const unit = TILE / 4096
const points = []
for (let i = 0; i < position.length; i += 3)
  points.push(new Vector3(position[i], position[i + 1] + 0.68, position[i + 2]))

function probe(origin, direction) {
  const ray = new Ray(origin, direction), p = new Vector3()
  let hit
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, p)) continue
    const distance = origin.distanceTo(p)
    if (!hit || hit.distance > distance) hit = { distance, y: p.y, kind: detail[3 * a + 2] }
  }
  return hit
}

// Use the three mapped sight lines, not the model's frame. All rays start
// a metre out; d positive is a recess in the respective wall.
function edge(x, z, dx, dz) {
  const along = new Vector3(dx, 0, dz).normalize()
  const inward = new Vector3(along.z, 0, -along.x)
  const origin = new Vector3(x * unit, 0, z * unit)
  const at = (s, h, d) => origin.clone().addScaledVector(along, s).addScaledVector(inward, d).setY(h)
  return {
    at, origin, inward,
    ray(s, h) {
      const hit = probe(at(s, h, -1), inward)
      return { kind: hit.kind, d: hit.distance - 1 }
    },
  }
}
const street = edge(-303, -4311, 5, 14)
const front = street.ray
const right = edge(-298, -4297, 17, -7).ray
const garden = edge(-287, -4318, -16, 7).ray
const close = (value, target) => assert.ok(Math.abs(value - target) < 0.002, `${value} != ${target}`)

test('39 Commerce: each street opening has two recessed pairs, meeting rail and three-part head', () => {
  for (const x of [1.28, 3.37, 5.46]) {
    for (const [y, h] of [[1.8, 3.6], [5, 6.75]]) {
      const mid = (y + h) / 2
      for (const s of [x - 0.21, x + 0.21]) {
        close(front(s, mid - 0.35).d, 0.18)
        close(front(s, mid + 0.35).d, 0.141)
        assert.ok(front(s, mid + 0.35).kind > 9)
        close(front(s, mid).d, 0.089)
      }
      close(front(x, mid - 0.34).d, 0.146)
      close(front(x, y - 0.06).d, -0.115)
      close(front(x, h + 0.27).d, -0.081)
      close(front(x, h + 0.246).d, -0.105)
      assert.ok(front(x + 0.4, h + 0.26).d >= -0.008)
    }
  }
})

test('the returns differ: deep garden opening, lone right stack and a wide garden dormer', () => {
  close(garden(1.1, 2.7).d, 0.32)
  close(garden(1.29, 5.6).d, 0.141)
  for (const t of [2, 3.5, 5.5]) assert.ok(Math.abs(garden(t, 2.7).d) < 0.009)
  for (const h of [0.52, 2.04, 5.55]) assert.equal(right(5.74, h).kind, 9.375)
  assert.ok(Math.abs(right(1.2, 5.55).d) < 0.009)
  for (const x of [5.47, 6.16, 6.84]) assert.ok(garden(x, 8.55).kind > 9)
  for (const [ray, x] of [[front, 2.07], [front, 4.66], [right, 5.72]]) {
    close(ray(x - 0.185, 8.54).d, -0.064)
    close(ray(x + 0.19, 9.22).d, -0.103)
    close(ray(x, 10.065).d, -0.32)
  }
})

test('steep shingled apron below a shallow falling deck, not an extruded third storey', () => {
  for (const [x, d, y] of [[1.4, 1.3, 10.779], [4, 3, 10.681], [5.2, 7, 10.5]]) {
    const hit = probe(street.at(x, 15, d), new Vector3(0, -1, 0))
    close(hit.y, y)
    assert.equal(hit.kind, 5)
  }
  assert.ok(front(3.4, 9.98).d > front(3.4, 8.15).d + 0.24)
  close(front(3.4, 7.98).d, -0.367)
})

test('open area railing above a shallow base, with a metre clear of the Commerce curb', () => {
  close(front(0.12, 0.59).d, -0.456)
  assert.ok(front(0.184, 0.59).d > -0.01)
  close(front(0.184, 0.94).d, -0.454)
  const road = edge(-321, -4324, 18, 44)
  const rear = edge(-281, -4304, -6, -14)
  assert.ok(index.length / 3 < 12000)
  for (const p of points) {
    const d = p.clone().sub(street.origin).dot(street.inward)
    assert.ok(p.y >= -0.601 && p.y < 10.85 && d > -0.491)
    assert.ok(p.clone().sub(road.origin).dot(road.inward) >= 4.5)
    assert.ok(p.clone().sub(rear.origin).dot(rear.inward) >= -0.002)
  }
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9)
  }
})

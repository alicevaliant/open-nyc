import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1016240.js'
import spec from '../surveys/1016240.json' with { type: 'json' }

const batch = new Batch()
draw(batch, spec)
const { position, index, detail } = batch.pack()
const [a, b] = spec.ring
const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz)
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
  points.push(new Vector3((dx*x + dz*z)/len, position[i + 1] + 0.68, (dz*x - dx*z)/len))
}

function sample(origin, direction) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...direction))
  const p = new Vector3()
  let hit, distance = Infinity
  for (let i = 0; i < index.length; i += 3) {
    const [a, b, c] = [index[i], index[i+1], index[i+2]]
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, p)) continue
    const d = ray.origin.distanceTo(p)
    if (d < distance) {
      hit = { height: p.y, depth: p.z, kind: detail[3*a+2] }
      distance = d
    }
  }
  return hit
}
const top = (x, d) => sample([x, 80, d], [0, -1, 0]).height
const front = (x, y) => sample([x, y, -10], [0, 0, 1])
const close = (a, b) => assert.ok(Math.abs(a-b) < 0.003, `${a} vs ${b}`)

test('1016240: finite packed mesh, bounded relief and street clearance', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(index.every(i => i < points.length))
  assert.equal(sample([10, 80, -8], [0, -1, 0]), undefined)
})

test('153 Fifth: roof court, high returns and descending rear shelves', () => {
  close(top(8, 10), 22.93)
  close(top(3, 5), 30.5)
  close(top(17, 6), 30.65)
  close(top(2, 21), 28.5)
  close(top(9, 21), 10.54)
  close(top(15, 21), 6.34)
  close(top(9.53, -0.2), 30.036)
})

test('153 Fifth: tall recessed center lights, iron rails, balcony and modillion cornice', () => {
  for (const x of [5.83, 9.5, 13.17]) {
    for (const y of [7.8, 13, 16, 20.18]) {
      const hit = front(x, y)
      close(hit.depth, 0.22)
      assert.ok(hit.kind > 9.125)
    }
    close(front(x, 14.47).depth, -0.26)
  }
  close(front(8.93, 1.6).depth, 0.38)
  close(front(7.6, 9.97).depth, -0.63)
  close(front(12, 22.69).depth, -1.08)
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1015764.js'
import spec from '../surveys/1015764.json' with { type: 'json' }

const m = new Batch()
draw(m, spec)
const { position, detail, index } = m.pack(), vertices = []
const [ax, az] = spec.ring[0], [bx, bz] = spec.ring[1]
const span = Math.hypot(bx - ax, bz - az), u = (bx - ax) / span, v = (bz - az) / span
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - (ax * TILE) / 4096, z = position[i + 2] - (az * TILE) / 4096
  vertices.push(new Vector3(u * x + v * z, position[i + 1] + 0.68, v * x - u * z))
}

function probe(origin, dir) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...dir)), p = new Vector3()
  let nearest = Infinity, result
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(vertices[a], vertices[b], vertices[c], false, p)) continue
    const d = p.distanceTo(ray.origin)
    if (d < nearest) {
      nearest = d
      result = { h: p.y, depth: p.z, kind: detail[a * 3 + 2] }
    }
  }
  return result
}
const front = (x, y) => probe([x, y, -4], [0, 0, 1])
const top = (x, d) => probe([x, 42, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('1 West 29th: measured nave slopes and flanking pinnacles, no tower knitted into the gable', () => {
  assert.ok(position.every(Number.isFinite) && index.length / 3 < 12000)
  near(top(14, 4).h, 14.09 + (20.106 - 14.09) * 4 / 10.664)
  near(top(14, 16).h, 13.92 + (20.106 - 13.92) * 5.672 / 11.008)
  near(top(14, 10.66).h, 20.2)
  assert.ok(top(30.85, 0.17).h > 23.5 && top(30.85, 21.29).h > 23.5)
  assert.ok(top(31, 10.7).h < 21)
  assert.equal(top(33, 10.7), undefined)
})

test('1 West 29th: round-headed light in the south shoulder and stepped nave piers', () => {
  const shoulder = (d, y) => probe([36, y, d], [-1, 0, 0])
  assert.ok(shoulder(4.18, 11.6).kind > 9.125)
  assert.equal(shoulder(4.18, 12.85).kind, 0)
  assert.equal(shoulder(17.6, 11.6).kind, 0)
  near(front(26.65, 2).depth, -0.9)
  near(front(26.65, 9).depth, -0.65)
})

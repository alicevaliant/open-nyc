import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1011691.js'
import spec from '../surveys/1011691.json' with { type: 'json' }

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
// Probe the wall behind the projecting escape.
const front = (x, y) => probe([x, y, -0.3], [0, 0, 1])
const top = (x, d) => probe([x, 42, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('24 Ninth Avenue: 21 Hudson sash bays, separate nose and escape door', () => {
  assert.ok(position.every(Number.isFinite) && index.length <= 36000)
  assert.equal(spec.fit.bays.length, 21)
  for (const x of spec.fit.bays) {
    near(front(x, 12.5).depth, 0.15)
    assert.equal(front(x, 12.5).kind, 9.375)
    near(front(x, 13.3).depth, 0.135)
    near(front(x + 0.61, 12.5).depth, 0)
  }
  // Look inward, normal to the narrow north end of the wedge.
  assert.equal(probe([57, 13.2, -0.52], [-0.917, 0, 0.399]).kind, 9.375)
  near(front(50.59, 7.46).depth, 0.17)
  near(front(48.21, 4.55).depth, 0)
  near(top(48.7, -0.52).h, 11.8)
})

test('24 Ninth Avenue: continuous sloped roof behind cornice and clear retail frontage', () => {
  near(top(10, 7).h, 14.74638)
  near(top(50, 1).h, 15.10369)
  near(top(12, -0.4).h, 15.45)
  for (const { x, y, z } of vertices) {
    if (x > 43.4 && x < 48.7 && y <= 4.2) assert.ok(z > -0.002)
  }
})

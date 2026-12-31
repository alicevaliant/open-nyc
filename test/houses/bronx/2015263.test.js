import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse } from '../../../support/house-mesh.js'
import { Ray, Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/bronx/2015263.js'
import spec from '../../../surveys/2015263.json' with { type: 'json' }

const { position, index, detail } = packHouse(draw, spec)
const points = []
const [[x0, z0], [x1, z1]] = spec.ring
const span = Math.hypot(x1 - x0, z1 - z0)
const u = (x1 - x0) / span, v = (z1 - z0) / span
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - x0 * TILE / 4096
  const z = position[i + 2] - z0 * TILE / 4096
  points.push(new Vector3(u * x + v * z, position[i + 1] + 0.68, u * z - v * x))
}

function probe(origin, dir) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...dir))
  const p = new Vector3()
  let best = Infinity, hit
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, p)) continue
    const d = ray.origin.distanceToSquared(p)
    if (d >= best) continue
    best = d
    hit = { y: p.y, z: p.z, kind: detail[3 * a + 2] }
  }
  return hit
}
const front = (x, y) => probe([x, y, 5], [0, 0, -1])
const above = (x, z, y = 16) => probe([x, y, z], [0, -1, 0])
const near = (v, expected) => assert.ok(Math.abs(v - expected) < 0.003, `${v} vs ${expected}`)

test('Jerome Park: ten wide lights, four narrow ones and four horizontal tiers', () => {
  const posts = Array.from({ length: 11 }, (_, i) => 3.64 + 1.812 * i)
  posts.push(22.73, 23.67, 24.60, 25.62)
  for (let i = 1; i < posts.length; i++) {
    const x = (posts[i - 1] + posts[i]) / 2
    for (const y of [0.9, 1.51, 2.2, 2.8]) {
      assert.ok(front(x, y).kind > 9.1)
      near(front(x, y).z, -0.074)
      near(front(posts[i], y).z, 0.011)
    }
    for (const y of [0.64, 1.275, 1.91, 2.55, 3.19]) near(front(x, y).z, 0.079)
  }
  near(front(1.8, 2.1).z, 0.012)
  near(front(1.8, 2.14).z, 0)
})

test('Jerome Park: a pair of deep-set leaves below the taller divided lights', () => {
  for (const x of [26.06, 27.10]) {
    near(front(x + 0.52, 2.21).z, -1.32) // independent head below the transom
    near(front(x + 0.52, 1.07).z, -1.316)
    near(front(x + 0.52, 0.53).z, -1.488)
    near(front(x + 0.07, 1.85).z, -1.327)
    near(front(x + 0.126, 1.85).z, -1.42)
    near(front(x + 0.17, 1.85).z, -1.488)
  }
  near(front(27.10, 1.5).z, -1.52) // joint between the leaves
  near(front(27.10, 3.5).z, -1.37) // mullion only above
  for (const x of [25.84, 28.33]) near(front(x, 1.07).z, -1.488) // no rail on sidelights
})

test('Jerome Park: recessed canopy beams, raised rim and an inset divided strip above', () => {
  const under = (x, z) => probe([x, 5, z], [0, 1, 0]).y
  near(under(27, 1.04), 5.294)
  near(under(27, 1.72), 5.43)
  near(under(27, 1.89), 5.456)
  near(above(27, 1.81).y, 5.84)
  near(above(24.61, 1.81).y, 5.773)
  near(front(27.065, 6.21).z, -1.38)
  for (const x of [26.5, 27.65]) near(front(x, 6.21).z, -1.485)
})

test('Eames Place: doors behind corner glass and two distinct overhangs', () => {
  for (const x of [26.51, 27.71]) {
    near(front(x, 1.8).z, -1.488)
    near(front(x, 2.31).z, -1.331)
    near(front(x, 3.6).z, -1.488)
    near(front(x, 5.64).z, 1.949)
    near(front(x, 7.01).z, 0.072)
  }
  near(above(12, -14).y, 4.74)
  near(above(24, -7).y, 4.74)
  near(above(24, -17).y, 7.191)
  near(above(27, -24).y, 7.212)
  near(above(17, -0.1).y, 5.08)
  assert.equal(above(12, 0.5), undefined)
  assert.ok(index.length < 2400 * 3)
})

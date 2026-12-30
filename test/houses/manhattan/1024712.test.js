import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse } from '../../../support/house-mesh.js'
import { Ray, Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/manhattan/1024712.js'
import spec from '../../../surveys/1024712.json' with { type: 'json' }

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
const above = (x, z, y = 50) => probe([x, y, z], [0, -1, 0])
const near = (v, expected) => assert.ok(Math.abs(v - expected) < 0.003, `${v} vs ${expected}`)

test('245 West 44th: five upper arched surrounds and aligned rectangular sashes', () => {
  for (let i = 0; i < 5; i++) {
    const x = 31.4 + i * 2.55
    for (const h of [9, 12, 14.84, 18.94]) assert.ok(front(x, h).kind > 9.1)
    near(front(x, 21.04).z, 0.32)
    assert.ok(front(x + 0.85, 19.48).kind < 9)
  }
  assert.ok(front(3.12, 11.75).kind > 9.1)
  assert.ok(front(3.12, 15.54).z > 0.06)
  assert.ok(front(18.56, 21.82).z > 0.2)
})

test('Staggered gallery projections and hipped roof below the eastern setback', () => {
  near(front(18.2, 8.7).z, 1.68)
  near(front(27.8, 3.92).z, 1.79)
  near(front(10, 3.48).z, 3.72)
  assert.equal(above(-0.17, 0.5), undefined)
  near(above(15, -12).y, 22)
  near(above(15, -3).y, 18.52)
  near(above(37, -1).y, 19.77)
  near(above(37, -5).y, 22.8)
  near(above(37, -11).y, 25.82)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length / 3 < 12000)
})

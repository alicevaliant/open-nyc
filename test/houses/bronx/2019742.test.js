import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse } from '../../../support/house-mesh.js'
import { Ray, Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/bronx/2019742.js'
import spec from '../../../surveys/2019742.json' with { type: 'json' }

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

const c = span * TILE / 8192

test('St. Barnabas: six pilasters, two narrow fanlights and a taller double door', () => {
  for (const dx of [-7.67, -4.62, -1.71, 1.71, 4.62, 7.67]) {
    near(front(c + dx, 4.5).z, 0.21)
    assert.ok(front(c + dx, 11.35).z > 0.4)
  }
  for (const dx of [-2.97, 0, 2.97]) {
    const door = front(c + dx + 0.22, 2.5)
    assert.ok(door.kind > 9)
    near(door.z, 0.094)
    near(front(c + dx + 0.07, dx ? 3.46 : 3.89).z, 0.04)
  }
  near(front(c + 0.93, 9.46).z, 0.224)
  near(front(c, 9.46).z, 0.026)
  near(front(c + 1.167, 9.46).z, 0)
  near(front(c + 0.32, 18.31).z, 0.173)
})

test('Martha Avenue: seven rises, sloped nave, lower chancel and offset eastern wing', () => {
  for (let i = 0; i < 7; i++) near(above(c, 0.72 + i * 0.294, 2).y, 1.05 - i * 0.15)
  assert.equal(above(c, 2.74), undefined)
  near(above(c - 0.04, -10).y, 16.65)
  near(above(c - 0.04 - c / 2, -10).y, 14.65)
  near(above(1.8, -30).y, 8.64)
  near(above(13.6, -31).y, 6.48)
  near(above(-2, -41).y, 12.11)
  assert.equal(above(-2, -34), undefined)
  assert.ok(index.length / 3 <= 12000 && position.every(Number.isFinite))
})

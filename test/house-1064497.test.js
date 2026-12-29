import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1064497.json' with { type: 'json' }

const [tx, ty] = spec.tile
const file = new URL(`../public/harbor/14-${tx}-${ty}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
const match = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry().filter((ring) => match(feature, [ring], 1064497))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1064497)(m)
const { position, index, detail } = m.pack()
const [[a, b], [c, d]] = spec.ring
const length = Math.hypot(c - a, d - b)
const u = (c - a) / length, v = (d - b) / length
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a * TILE / 4096, z = position[i + 2] - b * TILE / 4096
  points.push(new Vector3(x * u + z * v, position[i + 1] + 0.68, x * v - z * u))
}

function hit(from, direction) {
  const ray = new Ray(new Vector3(...from), new Vector3(...direction))
  let nearest = Infinity, result
  const p = new Vector3()
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, p)) continue
    const dist = ray.origin.distanceTo(p)
    if (dist < nearest) {
      nearest = dist
      result = { x: p.x, y: p.y, depth: p.z, kind: detail[3 * a + 2] }
    }
  }
  return result
}
const front = (x, h) => hit([x, h, -4], [0, 0, 1])
const top = (x, z) => hit([x, 50, z], [0, -1, 0])
function near(actual, target, tolerance = 0.003) {
  assert.ok(Math.abs(actual - target) < tolerance, `${actual} vs ${target}`)
}

test('1064497: packed relief stays on its lot and within the detail budget', () => {
  assert.ok(index.length / 3 < 12000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (const p of points) if (p.y < 2) assert.ok(p.z > -1.01)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9)
  }
})

test('St. Jude: check both elevations and the recessed entry against the corner perspective', () => {
  for (const [x, d, h, px, py] of spec.sources[0].marks) {
    const t = 1 + 0.02985 * x + 0.03018 * d
    const sx = 289 + (1930 * 0.02985 * x - 1510 * 0.03018 * d) / t
    const sy = 450 + (135 - (522 / 7.15) * h) / t
    const error = Math.hypot(sx - px, sy - py)
    assert.ok(error < 6, `missed ${px}, ${py} by ${error} px`)
  }
})

test('St. Jude: four red leaves, each with three by four slit lights at the diagonal cut', () => {
  const diagonal = (t, h) => hit([1.18 + 2.83 * t - 4, h, 4.135 - 2.83 * t - 4], [1, 0, 1])
  for (let i = 0; i < 4; i++) {
    for (const j of [1, 2, 3]) {
      for (let b = 0; b < 4; b++) {
        const p = diagonal((i + j / 4) / 4, 0.41 + b * 0.54)
        near(p.x + p.depth, 5.315 - 0.063 * Math.SQRT2)
        near(p.kind, 9.375)
      }
    }
    near(diagonal((i + 0.5) / 4, 0.7).kind, 0)
  }
  near(front(2, 4.5).depth, 0)
  near(front(2, 0.7).depth, 3.315 - 0.049 * Math.SQRT2)
  near(front(4.3, 1).depth, -0.076)
  near(front(7.16, 2.03).depth, -0.121)
  near(hit([1.5, 0.9, 1.4], [0, -1, 0]).y, 0.008)
  near(top(0.18, -0.72).y, 0.008)
})

test('St. Jude: low plane slopes inside a level parapet with two small rises', () => {
  near(top(0.09, 2).y, 7.15)
  near(top(2, 0.1).y, 7.15)
  near(top(1, 1).y, 6.171)
  near(top(20, 20).y, 6.468)
  near(top(19.3, 6.7).y, 7.085)
  near(top(7.1, 18.65).y, 7.01)
})

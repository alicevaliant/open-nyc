import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1063403.json' with { type: 'json' }

const [tx, ty] = spec.tile
const file = new URL(`../public/harbor/14-${tx}-${ty}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
const match = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry().filter((ring) => match(feature, [ring], 1063403))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1063403)(m)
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
const top = (x, z) => hit([x, 90, z], [0, -1, 0])
function near(actual, target, tolerance = 0.003) {
  assert.ok(Math.abs(actual - target) < tolerance, `${actual} vs ${target}`)
}

test('710 West 168th Street: projecting canopy, three entrance stacks and stair-stepped skyline', () => {
  assert.ok(index.length / 3 < 12000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9)
  }
  near(top(6.6, 4).y, 32.36)
  near(top(6.6, 0.16).y, 33.4)
  near(top(6.6, 11).y, 45.86)
  near(top(6.6, 15).y, 58.17)
  near(top(6.6, 26).y, 49.97)
  near(top(6.6, 42).y, 58.21)
  near(top(18, 26).y, 7.31)
  near(top(6.6, -4.2).y, 3.89)
  assert.equal(top(6.6, -5.2), undefined)
  near(front(6.6, 2.1).depth, -0.12)
  for (const x of [4.16, 6.6, 9.04]) {
    for (let i = 0; i < 8; i++) {
      const y = 5.22 + i*3.52
      near(front(x, y).depth, -0.071)
      near(front(x, y).kind, 9.375)
    }
  }
  const [a,b,c,d,e,f,g,h] = spec.fit.projection
  for (const [x,y,px,py] of spec.sources[0].marks) {
    const w = g*x + h*y + 1
    assert.ok(Math.hypot((a*x+b*y+c)/w-px, (d*x+e*y+f)/w-py) < 6)
  }
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1054123.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1054123))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1054123)(m)
const { position, index, detail } = m.pack()
const [a, b] = spec.ring
const angle = Math.atan2(b[1] - a[1], b[0] - a[0])
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
  points.push(new Vector3(x, position[i + 1] + 0.68, z).applyAxisAngle(new Vector3(0, 1, 0), angle))
}

function probe(origin, direction) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...direction))
  const p = new Vector3()
  let nearest = Infinity, hit
  for (let i = 0; i < index.length; i += 3) {
    if (!ray.intersectTriangle(points[index[i]], points[index[i + 1]], points[index[i + 2]], false, p)) continue
    const d = p.distanceTo(ray.origin)
    if (d < nearest) {
      nearest = d
      hit = { x: p.x, y: p.y, z: p.z, kind: detail[3 * index[i] + 2] }
    }
  }
  return hit
}
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 40, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.003, `${a} vs ${b}`)

test('1054123 production match has a bounded, nondegenerate mesh', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    assert.ok(new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]]).getArea() > 1e-9)
  }
})

test('East 127th Street: packed crowns and sills follow the photographed lights', () => {
  const { axes, tiers, projection } = spec.fit
  const targets = []
  for (const i of [2, 1, 0]) for (const x of axes) {
    const [sill, crown] = !i && x === axes[2] ? [2.28, 5.23] : tiers[i]
    targets.push([x, crown], [x, sill])
  }
  for (const [i, [x, y]] of targets.entries()) {
    const p = points.find(p => Math.hypot(p.x - x, p.y - y) < 0.003 && p.z < -0.13)
    assert.ok(p, `missing cut ${i}`)
    const [u, v, w] = projection.map(([a, b, c]) => a * p.x + b * p.y + c)
    const [s, t] = spec.sources[0].marksPx[i]
    assert.ok(Math.hypot(u / w - s, v / w - t) < 10, `control ${i}: ${u / w},${v / w}`)
  }
})

test('20 East 127: reveals, double door, stoop, cornice and descending deck', () => {
  for (const x of spec.fit.axes) for (const y of [7.05, 10.12]) {
    const p = front(x, y)
    near(p.z, -0.158)
    assert.equal(p.kind, 9.375)
  }
  near(front(4.75, 3.9, 0.25).z, -0.169)
  near(top(4.64, -0.8).y, 2.28)
  near(top(4.64, -3.02).y, 2.28 * 5 / 13)
  near(front(2.5, 14).z, 0.59)
  near(top(3, 2).y, 13.022)
  near(top(3, 11).y, 12.427)
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1057150.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1057150))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1057150)(m)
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
const top = (x, d) => probe([x, 50, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('1057150 exact production ring: packed triangle budget and valid geometry', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9)
  }
})

test('329 West 101st: five top arches over six lower arches and two projecting bows', () => {
  const { pairs, tiers, attic, projection } = spec.fit
  const controls = [...pairs.slice(0, 2).map(x => [x, 5.787]),
    ...pairs.slice(2, 4).map(x => [x, tiers[0][1]]), ...attic.map(x => [x, 19.588])]
  for (const [i, [x, y]] of controls.entries()) {
    const [p, q, w] = projection.map(([a, b, c]) => a*x + b*y + c)
    const [u, v] = spec.sources[0].controlsPx[i]
    assert.ok(Math.hypot(p/w-u, q/w-v) < 6)
    const pane = front(x, y-0.14)
    near(pane.kind, 9.375)
    near(pane.z, -0.18)
  }
  for (const x of pairs) near(front(x+0.19,5.32).kind,9.375)
  for (const x of [1.54, 3.55, 11.42, 13.51]) {
    for (const [y] of tiers) near(front(x,y+0.57).z, 0.16)
  }
  near(top(7.39, -1.27).y, 0.45)
})

test('329 West 101st: shallow drain valley, rooftop block and open side courts', () => {
  for (const d of [1, 13, 23]) near(top(7.23,d).y, 21.327 + 0.03757*Math.abs(d - 13.163))
  near(top(7.4, 5.12).y, 24.4)
  for (const x of [1,14]) assert.equal(top(x,14.2), undefined)
  assert.ok(points.every(p => p.z < 1.9))
})

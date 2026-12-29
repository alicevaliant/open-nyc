import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1078948.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1078948))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1078948)(m)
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
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('the packed shell and trim fit within the study budget', () => {
  assert.ok(index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9)
  }
})

test('Market: the packed lancets and fanlights return to the photographed points', () => {
  const { axes, marketProjection } = spec.fit
  let control = 0
  for (const h of [10.39, 5.57]) for (const x of axes) {
    const hit = front(x + 0.09, h - 0.24)
    assert.equal(hit.kind, 9.375)
    const [u, v, w] = marketProjection.map(([a, b, c]) => a * x + b * h + c)
    const [px, py] = spec.sources[0].marketCrownsPx[control++]
    assert.ok(Math.hypot(u / w - px, v / w - py) < 5)
  }
  for (const x of axes) {
    near(front(x + 0.27, 1.96).z, 0.095)
    near(front(x + 0.11, 7.62).z, 0.055)
    near(top(x, -0.87).y, 0.38)
  }
  near(front(10.55, 15.22).z, 0.04)
})

test('Henry: five long lights below the measured roof, including the narrow rear return', () => {
  for (const d of spec.fit.henryDepths) for (const h of [3.21, 7.18]) {
    const hit = probe([-2, h, -d - 0.13], [1, 0, 0])
    assert.equal(hit.kind, 9.375)
  }
  for (const x of [1, 6, 10.66, 14, 20]) near(top(x, 17).y, 18.41 - 0.60253 * Math.abs(10.66 - x))
  near(top(10.66, 3.6).y, 24.655)
  near(top(10.66, 5.6).y, 24.655 - 2 * 0.725 / 2.95)
  assert.equal(top(1, 24), undefined)
  near(top(6, 24).y, 18.41 - 0.60253 * 4.66)
})

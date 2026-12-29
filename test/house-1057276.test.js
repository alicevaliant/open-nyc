import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1057276.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1057276))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1057276)(m)
const { position, index, detail } = m.pack()
const [a, , b] = spec.ring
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

test('1057276 exact production ring: packed triangle budget and valid geometry', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9)
  }
})

test('319 West 107th: bow corners and recessed arches align with the photographed planes', () => {
  const { projection, bow, arches } = spec.fit
  const { bowPx, crownsPx } = spec.sources[0]
  const check = (x, y, z, [u, v]) => {
    const [s, t, w] = projection.map(([a, b, c, d]) => a * x + b * y + c * z + d)
    assert.ok(Math.hypot(s / w - u, t / w - v) < 5, `miss at ${u}, ${v}`)
  }
  const offset = x => Math.min(x / 3.094956, (6.287648 - x) / 3.192692) * 0.814462
  for (const [i, [l, r, y, h]] of bow.entries()) {
    check(l, h, offset(l), bowPx[i])
    check(r, y, offset(r), bowPx[i].slice(2))
    const x = (l + r) / 2, pane = front(x, y + 0.471, offset(x) - 0.085)
    near(pane.kind, 9.375)
    assert.ok(pane.z < offset(x) - 0.2)
  }
  for (const [i, [x, r, , spring]] of arches.entries()) {
    check(x, spring + r, 0, crownsPx[i])
    const head = front(x + 0.11, spring + 0.28, -0.09)
    near(head.z, i === 1 ? -0.31 : -0.23)
  }
  near(probe([5, 3, 0.53], [0, -1, 0]).y, 1)
  near(probe([5, 3, 1.03], [0, -1, 0]).y, 5 / 6)
  assert.ok(points.every(p => p.z < 2.22 && p.y > -0.5))
})

test('319 West 107th: steep front ridge gives way to a shallow deck and lower wing', () => {
  const [a, b, c] = spec.fit.plane
  for (const d of [5.42, 10.31, 17.05]) near(top(3, d).y, a + b * 3 + c * d)
  near(top(3.1, 3.72).y, 19.42)
  near(top(3.3, 15.49).y, 19.57)
  near(top(4, 21).y, 14.22)
  near(top(0.1, 3.11).y, 20.8)
  near(top(5.78, 3.5).y, 21.7)
  assert.equal(top(0.4, 21), undefined)
})

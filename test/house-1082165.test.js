import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1082165.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1082165))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1082165)(m)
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

test('1082165 exact production ring: packed triangle budget and valid geometry', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9)
  }
})

test('Butler Library: fifteen gridded windows behind fourteen free columns match the campus elevation', () => {
  const { axes, projection, shaftPx, openingPx } = spec.fit
  const pixel = (x, y) => {
    const [u, v, w] = projection.map(([p, q, r]) => p * x + q * y + r)
    return [u / w, v / w]
  }
  assert.equal(axes.length, 15)
  for (const [i, x] of axes.entries()) {
    const pane = front(x + 0.12, 14.18)
    near(pane.z, -1.83)
    near(pane.kind, 9.25)
    assert.ok(Math.abs(pixel(pane.x - 0.12, pane.y)[0] - openingPx[i]) < 1)
    if (!i) continue
    const shaft = front((x + axes[i - 1]) / 2, 14.18)
    assert.ok(shaft.z > 0.2 && shaft.z < 0.27)
    assert.ok(Math.abs(pixel(shaft.x, shaft.y)[0] - shaftPx[i - 1]) < 1.6)
  }
})

test('Wing arches, lamps, opening and steps stand ahead of distinct stack and service roofs', () => {
  for (const x of [-4.47, 64.22]) {
    near(front(x + 0.26, 14.54).kind, 9.25)
    near(front(x + 0.26, 15.07).kind, 0)
  }
  for (const x of [26.01, 33.65]) near(front(x, 4.3).kind, 9)
  near(front(30.38, 1.85).kind, 9.25)
  for (const [x, d, y] of [[29.9, -1.36, 0.01], [29.9, -0.86, 0.16], [-6, 4, 20.79],
    [57, 4, 25.37], [63, 23, 26.12], [13, 23, 30.29], [29, 13, 33.45],
    [31, 21, 34.68], [30, 28, 35.53], [4, 28, 34.255], [30, 47, 26.7]]) near(top(x, d).y, y)
})

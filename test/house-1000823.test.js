import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1000823.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1000823))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1000823)(m)
const { position, index, detail } = m.pack()
const [a, , b] = spec.ring
const angle = Math.atan2(b[1] - a[1], b[0] - a[0])
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
  points.push(new Vector3(x, position[i + 1] + 0.9, z).applyAxisAngle(new Vector3(0, 1, 0), angle))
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
const top = (x, d) => probe([x, 60, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('1000823 exact production ring: packed triangle budget and valid geometry', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9)
  }
})

test('41 Broad: leave the upper stack generated; roof pitch meets a level support', () => {
  const upper = [...features(tile.building)].find(f => f.id === 3782915332)
  assert.equal(match(upper, upper.loadGeometry(), spec.bin), undefined)
  near(top(12, 0.8).y, 37.73)
  for (const d of [2, 3.5, 5.2, 6.5]) near(top(12, d).y, 40.114 + 0.7595 * d)
  near(top(12, 12).y, 46.9)
})

test('41 Broad: recessed windows and fluted order follow the bent frontage', () => {
  const { axes, rows, projection } = spec.fit
  for (const [i, ...mark] of spec.sources[0].marksPx) {
    const x = axes[i]
    for (const [j, y] of [rows[0][1], rows[1][1], rows[1][0]].entries()) {
      const [u, v, w] = projection.map(([l, r, t]) => l * x + r * y + t)
      assert.ok(Math.hypot(u / w - mark[j * 2], v / w - mark[j * 2 + 1]) < 7)
    }
  }
  for (const [i, x] of axes.entries()) {
    const station = x + 0.25
    const bow = 0.789766 * Math.min(station / 15.024205, (32.940072 - station) / 17.915867)
    for (const [y] of rows) {
      const pane = front(station, y + 0.45)
      near(pane.z, bow - (y >= 17.45 && y <= 24.4 ? 0.66 : 0.34))
      near(pane.kind, 9.375)
    }
    if (i !== 6) assert.ok(front((x + axes[i + 1]) / 2, 22).z > 1.4)
  }
  assert.ok(front(16, 8).z > 2.5)
})

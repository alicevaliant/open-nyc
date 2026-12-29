import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1002347.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1002347))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1002347)(m)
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
const top = (x, d) => probe([x, 60, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('1002347 exact production ring: packed triangle budget and valid geometry', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9)
  }
})

test('Canal: deck drains back across the deep rear wings and leaves the two cutouts open', () => {
  const [base, dx, dd] = spec.fit.plane
  for (const [x, d] of [[1, 1], [28, 3], [18, 15], [3, 22], [15, 22], [26, 23]]) {
    near(top(x, d).y, base + dx * x + dd * d)
  }
  for (const x of [10, 20]) assert.equal(top(x, 22), undefined)
})

test('254 Canal: top row photo controls and sixteen plus twelve recessed bays on the packed mesh', () => {
  for (const [i, wall] of spec.fit.walls.entries()) {
    const [[a, b], [c, d]] = spec.ring
    const [l, r] = i ? [spec.ring.at(-1), [a, b]] : [[a, b], [c, d]]
    const width = Math.hypot(r[0] - l[0], r[1] - l[1]) * TILE / 4096
    const delta = Math.atan2(r[1] - l[1], r[0] - l[0]) - angle
    const u = Math.cos(delta), v = Math.sin(delta)
    const hit = (x, y) => {
      const off = i ? x - width : x
      return probe([u * off - 2 * v, y, v * off + 2 * u], [v, 0, -u])
    }
    const [p, q, s, t, w, f, g, h] = wall.projection
    const marks = spec.sources[0].topWindowsPx[i]
    assert.equal(marks.length, i ? 12 : 16)
    assert.equal(wall.count, marks.length)
    for (const [j, [cx, top, bottom]] of marks.entries()) {
      const x = wall.first + (width - 2 * wall.first) * j / (wall.count - 1)
      for (const [y, py] of [[19.95, top], [17.57, bottom]]) {
        const div = g * x + h * y + 1
        assert.ok(Math.abs((t * x + w * y + f) / div - py) < 6)
        if (py === top) assert.ok(Math.abs((p * x + q * y + s) / div - cx) < 6)
      }
      for (const [base, crown] of spec.fit.rows) {
        const pane = hit(x, base + 0.4)
        near(pane.kind, 9.375)
        near(pane.z * u - pane.x * v, -0.23)
        near(hit(x, crown - 0.21).kind, 9.375)
        assert.equal(hit(x - 0.48, crown - 0.14).kind === 9.375, base === 6)
      }
      near(hit(x + 0.3, 1.9).kind, 9.375)
    }
  }
})

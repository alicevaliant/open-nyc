import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1024792.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1024792))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1024792)(m)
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
const top = (x, d) => probe([x, 65, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('1024792 exact production ring: packed triangle budget and valid geometry', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9)
  }
})

test('219 West 49th Street: check eleven recesses against oblique window marks', () => {
  const { projection, openings } = spec.fit
  const marks = spec.sources[0].marksPx.sashes
  let i = 0
  for (const [sill, head, axes] of openings) {
    for (const x of axes) {
      const [, u, t, b] = marks[i++]
      const point = front(x, sill + 0.39)
      near(point.z, -0.19)
      for (const [y, v] of [[head, t], [sill, b]]) {
        if (y === head) near(front(x, y + 0.03).z, 0)
        else near(front(x, y - 0.03).z, 0.07)
        const [a, c, w] = projection.map(([p, q, r]) => p * point.x + q * y + r)
        assert.ok(Math.hypot(a / w - u, c / w - v) < 4)
      }
    }
  }
  assert.equal(i, 11)
})

test('219 West 49th Street: upper steps, low centre, diagonal rise and corner', () => {
  for (const [x, d, h] of [[8, 4, 18.86], [16, 4, 20.7], [21, 4, 22.15], [17, 16, 15.75],
    [2, 16, 19.67], [4, 21, 22.76], [15, -3, 4.41]]) near(top(x, d).y, h)
  const curve = front(22.1, 10)
  assert.ok(curve.z < -1 && curve.z > -1.2)
  near(front(12, 4.05, 7).z, 4.61)
})

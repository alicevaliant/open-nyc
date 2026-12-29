import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1000019.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1000019))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1000019)(m)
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

test('1000019 exact production ring: packed triangle budget and valid geometry', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9)
  }
})

test('State Street: separate shrine, tower, Watson pitch, rear decks and low court', () => {
  for (const [x, d, y] of [[8, 6, 10.46], [5.95, 1.32, 21.52], [5, 17, 12.955],
    [5, 12, 13.765], [7.6, 24, 11.94], [13.4, 19, 1.74], [8, 34, 6.665],
    [15, 8, 17.04], [20, 7, 18.21], [19, 10, 19.67]]) near(top(x, d).y, y)
  const [p, q, r, s] = spec.fit.slope
  for (const x of [13, 15, 17, 21, 23]) {
    const t = x - 17
    for (const d of [1, 3]) assert.ok(Math.abs(top(x, d).y - (p + q * t + r * d + s * t ** 2)) < 0.012)
  }
})

test('The four tall columns follow the bow, with open bays and a second level of railings', () => {
  const { projection, columns, capitalPx, basePx } = spec.fit
  function error(x, y, z, [u, v]) {
    const [a, b, w] = projection.map(([p, q, r, s]) => x * p + y * q - z * r + s)
    return Math.hypot(a / w - u, b / w - v)
  }
  for (const [i, x] of columns.entries()) {
    const z = front(x, 12.42, 6).z - 0.36
    near(front(x, 3.16, 6).z, z + 0.23)
    assert.ok(error(x, 12.45, z, capitalPx[i]) < 15)
    assert.ok(error(x, 5.62, z, basePx[i]) < 6)
    if (i < 3) assert.ok(front(x + 1.1, 7.02, 6).z < z - 0.05)
  }
  for (const x of [1.735, 9.66]) near(front(x + 0.12, 6.52).kind, 9.375)
  for (const y of [3.11, 7.47, 11.79, 14.28]) {
    const opening = probe([10.1, y + 0.16, 1.31], [1, 0, 0])
    near(opening.kind, 9.375)
  }
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1000807.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1000807))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1000807)(m)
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
const top = (x, d) => probe([x, 160, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('1 Exchange Plaza: recessed ribbon glass between brick courses on Broadway', () => {
  const { height, rows, pitch, glass, spanM, frontPanes } = spec.fit
  const base = height - rows * pitch
  const source = spec.sources[0]
  for (let i = 0; i < rows; i++) {
    const y = base + pitch * i + glass / 2
    const hit = front(6.7, y)
    near(hit.kind, 9.375)
    near(hit.z, -0.14)
    near(front(6.7, y + 1.5).z, 0)
    if (i && i <= source.stripCentersPx.length) {
      const j = (hit.y - base - glass / 2) / 3.64 - 1
      const pixel = -67.28 + 4502.04 / (6.3625 + j)
      assert.ok(Math.abs(pixel - source.stripCentersPx[i - 1]) < 2.2)
    }
  }
  for (let i = 0; i < frontPanes; i++) {
    const hit = front(i * spanM / frontPanes + 0.035, 9)
    near(hit.kind, 0)
    const t = (hit.x - 0.035) * 9 / spanM
    const px = (202.33 + 22.075 * t) / (1 - 0.01163 * t)
    assert.ok(Math.abs(px - source.mullionsAt328Px[i]) < 2)
  }
})

test('1 Exchange Plaza: both corners turn and deck meets the original upper part', () => {
  const w = spec.fit.spanM
  for (const x of [-0.7, w + 0.7]) {
    const returnFace = front(x, 10.5)
    assert.ok(returnFace.z < -0.02 && returnFace.z > -0.6)
  }
  near(top(5, 4).y, 113.68)
  assert.ok(index.length < 36000)
  for (const p of points) assert.ok(p.y <= 113.681 && p.z < 0.001)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9)
  }
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1000820.json' with { type: 'json' }

const path = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(path)))
const locate = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => locate(feature, [r], spec.bin))
const m = new Batch()
locate(feature, rings, spec.bin)(m)
const { index, position, detail } = m.pack()
const [a, b] = [[-1430, 2048], [-1424, 1994]]
const theta = Math.atan2(b[1] - a[1], b[0] - a[0])
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
  points.push(new Vector3(x, position[i + 1] + 0.68, z).applyAxisAngle(new Vector3(0, 1, 0), theta))
}

function probe(origin, direction) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...direction)), p = new Vector3()
  let distance = Infinity, result
  for (let i = 0; i < index.length; i += 3) {
    if (!ray.intersectTriangle(points[index[i]], points[index[i + 1]], points[index[i + 2]], false, p)) continue
    if (ray.origin.distanceTo(p) >= distance) continue
    distance = ray.origin.distanceTo(p)
    result = { x: p.x, y: p.y, d: -p.z, kind: detail[index[i] * 3 + 2] }
  }
  return result
}
const front = (x, y) => probe([x, y, 3], [0, 0, -1])
const roof = (x, d) => probe([x, 100, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.003, `${a} vs ${b}`)

test('1000820: dispatch one mapped part and pack a finite, nondegenerate shell', () => {
  assert.equal(rings.length, 1)
  assert.equal(locate(feature, rings, 0), undefined)
  assert.equal(locate(feature, [rings[0].slice(1)], spec.bin), undefined)
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const t = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(t.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})

test('Broad Street: no replacement of the lighter center or west extension', () => {
  for (const f of features(tile.building)) {
    if (![3786050102, 3786050092, 36933340].includes(f.id)) continue
    for (const ring of f.loadGeometry()) assert.equal(locate(f, [ring], spec.bin), undefined)
  }
  assert.equal(roof(12, 6), undefined)
  assert.equal(roof(3, 44), undefined)
  for (const x of [4, 20]) near(roof(x, 8).y, 74.855)
  near(roof(21, 26).y, 74.855)
  near(roof(5, 27).y, 79.575)
})

test('Broad Street: paired shaft openings, arches and heavy lower ledges on both arms', () => {
  for (const [left, width] of [[0, 9.0965], [17.2933, 7.2972]]) {
    for (const fraction of spec.fit.axes) {
      const x = left + width * fraction
      for (let i = 0; i < 11; i++) {
        const y = 20.36 + i * 3.615
        near(front(x, y).kind, 9.375)
        near(front(x, y + 2.35).kind, 0)
      }
      near(front(x + 0.27, 68.03).kind, 9.375)
      near(front(x + 0.27, 69.28).kind, 0)
      near(front(x + 0.17, 71.38).kind, 9.375)
    }
    near(front(left + 0.292 * width, 9.14).kind, 9.375)
    assert.ok(front(left + 0.5 * width, 16.38).d < -0.55)
  }
})

test('Broad Street: check the independently stretched arms against image marks', () => {
  const [a, b, c, d, e, f, g, h] = spec.fit.projection
  for (const [arm, t, y, u, v] of spec.sources[0].marksPx) {
    const [l, r] = spec.fit.rectifiedArms[arm]
    const x = l + t * (r - l), w = g * x + h * y + 1
    const px = (a * x + b * y + c) / w, py = (d * x + e * y + f) / w
    assert.ok(Math.hypot(px - u, py - v) < 4.5, `${u},${v}: ${px},${py}`)
  }
})

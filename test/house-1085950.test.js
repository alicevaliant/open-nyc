import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Vector3 } from 'three'
import { classifyRings } from '@mapbox/vector-tile'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1085950.json' with { type: 'json' }

function mesh(tile, id) {
  const match = studiesFor(tile.join(',')), selected = []
  const url = new URL(`../public/harbor/14-${tile.join('-')}.gz`, import.meta.url)
  for (const f of features(decode(gunzipSync(readFileSync(url))).building)) {
    if (f.id !== id) continue
    for (const rings of classifyRings(f.loadGeometry())) {
      const draw = match(f, rings, spec.bin)
      if (draw) selected.push(draw)
      assert.equal(match(f, rings, 0), undefined)
    }
  }
  assert.equal(selected.length, 1)
  const batch = new Batch()
  selected[0](batch)
  return batch.pack()
}
const { position, index, detail } = mesh(spec.tile, spec.feature)
const [a, b] = spec.ring, unit = TILE / 4096
const axis = Math.atan2(b[1] - a[1], b[0] - a[0])
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a[0] * unit, z = position[i + 2] - a[1] * unit
  points.push(new Vector3(x, position[i + 1] + 0.68, z).applyAxisAngle(new Vector3(0, 1, 0), axis))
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
      hit = { y: p.y, z: p.z, kind: detail[3 * index[i] + 2] }
    }
  }
  return hit
}
const front = (x, y) => probe([x, y, 3], [0, 0, -1])
const top = (x, d) => probe([x, 170, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('1085950: finite packed mesh within the individual budget', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length > 0 && index.length <= 36000 && index.every(i => i < points.length))
})

test('Water Street: only the central part draws; stop at the map joint under the crown', () => {
  const match = studiesFor(spec.tile.join(','))
  const url = new URL('../public/harbor/14-4823-6160.gz', import.meta.url)
  for (const f of features(decode(gunzipSync(readFileSync(url))).building)) {
    if (f.id === spec.feature) continue
    for (const rings of classifyRings(f.loadGeometry())) {
      assert.equal(match(f, rings, spec.bin), undefined)
    }
  }
  near(top(15, 10).y, 130.68)
  for (const x of [10.12, 13.09, 13.44, 16.06]) near(front(x, 1.7).z, 0)
  assert.ok(points.every(v => v.y <= 130.681 && v.z < 0.31))
})

test('Water Street: paired shaft, recessed base and slot axes in the oblique view', () => {
  const [a, b, c, d, e, f, g, h] = spec.fit.projection
  for (let i = 0; i < 7; i++) {
    const x = 31.37 * (i + 0.5) / 7
    near(front(x, 4).z, i === 2 || i === 3 ? 0 : -0.88)
    near(front(x, 12.3).z, -0.14)
    near(front(x, 13.8).z, 0.3)
    for (let j = 0; j < 30; j++) {
      const y = 17.25 + j * 3.807
      near(front(x - 0.74, y).kind, 9.375)
      near(front(x + 0.74, y).kind, 9.375)
      near(front(x, y).z, -0.075)
      near(front(x + 0.74, y + 1.6).z, -0.22)
    }
    const y = 9.075
    near(front(x, y).z, -0.18)
    const [u, v] = spec.fit.slotsPx[i], w = g * x + h * y + 1
    const error = Math.hypot((a * x + b * y + c) / w - u, (d * x + e * y + f) / w - v)
    assert.ok(error < 3, `slot ${i}: ${error} px`)
  }
})

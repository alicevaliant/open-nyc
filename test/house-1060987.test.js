import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1060987.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1060987))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1060987)(m)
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

test('Hamilton Terrace: six ranks of recessed openings return to the photograph', () => {
  const { bays, sill, height, pitch, projection } = spec.fit
  const [a, b, c, d, e, f, g, h] = projection
  function check(x, y, u, v) {
    const w = g * x + h * y + 1
    assert.ok(Math.hypot((a * x + b * y + c) / w - u, (d * x + e * y + f) / w - v) < 5)
  }
  function wall(hit) {
    assert.ok(Math.abs(hit.z) < 0.001 || Math.abs(hit.z - 0.012) < 0.001)
  }
  for (const [row, controls] of spec.sources[0].windowRimsPxBottomUp.entries()) {
    const y = sill + row * pitch
    for (const [j, [l, r]] of bays.entries()) {
      const [u, v, U, V] = controls[j]
      wall(front(l - 0.023, y + 1))
      wall(front(r + 0.023, y + 1))
      for (const x of [l + 0.16, r - 0.16]) {
        near(front(x, y + 1).z, -0.12)
        assert.equal(front(x, y + 1).kind, 9.375)
        wall(front(x, y + height + 0.02))
        near(front(x, y - 0.02).z, 0.062)
      }
      check(l, y + height, u, v)
      check(r, y, U, V)
    }
  }
})

test('five projecting rounded balcony lips sit over the deep portal, not on a continuous wall', () => {
  near(front(12.24, 1.8).z, -1.13)
  near(front(23.3, 1.2).z, -0.85)
  for (let j = 0; j < 5; j++) {
    const y = 4.15 + j * 2.613
    near(front(11.8, y + 0.31).z, 0.56)
    const turn = front(8.79, y + 0.36).z
    assert.ok(turn > 0.31 && turn < 0.4)
    near(front(11.8, y + 1.08).z, 0.56)
    near(front(11.8, y + 1.73).z, -1.396)
  }
})

test('stepped rooftop enclosures and rear courts survive shell packing', () => {
  for (const [x, d] of [[5, 5], [8, 18], [22, 27]]) near(top(x, d).y, 17.73)
  near(top(14, 11).y, 21.58)
  near(top(13.4, 12.5).y, 21.58)
  near(top(14.7, 18).y, 20.23)
  for (const [x, d] of [[3, 20], [17, 14], [24, 18], [16, 12.8]]) assert.equal(top(x, d), undefined)
})

test('the projecting cooling units follow the dated pane positions', () => {
  near(front(19.4, 2.7).z, 0.305)
  near(front(18.49, 2.7).z, -0.143)
  near(front(7.26, 2.723 + 4 * spec.fit.pitch).z, 0.318)
  near(front(22.76, 2.7).z, -0.143)
})

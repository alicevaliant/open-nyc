import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Vector3 } from 'three'
import { classifyRings } from '@mapbox/vector-tile'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1002288.json' with { type: 'json' }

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

test('1002288: finite packed mesh within the individual budget', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length > 0 && index.length <= 36000 && index.every(i => i < points.length))
})

test('Walker: suppress only the western clipped copy; main roof falls to a lower rear', () => {
  assert.equal(mesh([4823, 6159], 2496642630).index.length, 0)
  near(top(4, 2).y, 23.42)
  near(top(1.6, 4).y, 26.34)
  near(top(4, 22).y, 22.467)
  near(top(5, 27.5).y, 5.65)
})

test('Walker: door transom, pale field and recessed right entry from the photo', () => {
  for (const [i, [l, t, r, b]] of spec.fit.pixels.entries()) {
    const x = ((l + r) / 2 + 5) / 35
    const y = (160 - t - 6) / 35
    near(front(x, y).z, [-0.07, 0.076, 0][i])
    near(front(x, y).kind, 0)
    near(front(x, (160 - b + 11) / 35).z, [-0.14, 0.076, -0.95][i])
  }
  near(front(5.1, 3.68).z, 1.14)
  near(front(4.21, 0.06).z, 0.24)
})

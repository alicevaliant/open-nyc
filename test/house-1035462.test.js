import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Matrix3, Ray, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1035462.json' with { type: 'json' }

const url = new URL('../public/harbor/14-4825-6157.gz', import.meta.url)
const tile = decode(gunzipSync(readFileSync(url)))
const select = studiesFor(spec.tile.join(','))
const part = id => [...features(tile.building)].find(f => f.id === id)
const court = part(spec.feature)
const m = new Batch()
select(court, court.loadGeometry(), spec.bin)(m)
const { index, position } = m.pack()
const [[x, z], [b, d]] = spec.ring
const length = Math.hypot(b - x, d - z), cos = (b - x) / length, sin = (d - z) / length
const points = []
for (let i = 0; i < position.length; i += 3) {
  const dx = position[i] - x * TILE / 4096, dz = position[i + 2] - z * TILE / 4096
  points.push(new Vector3(dx * cos + dz * sin, position[i + 1] + 0.68, dz * cos - dx * sin))
}

function distance(from, direction) {
  const ray = new Ray(new Vector3(...from), new Vector3(...direction))
  const hit = new Vector3()
  let nearest = Infinity
  for (let i = 0; i < index.length; i += 3) {
    if (ray.intersectTriangle(points[index[i]], points[index[i + 1]], points[index[i + 2]], false, hit)) {
      nearest = Math.min(nearest, hit.distanceTo(ray.origin))
    }
  }
  return nearest
}

test('455 Madison: only the reentrant ground part is replaced', () => {
  for (const id of [1627640170, 1627640212, 2917185630, 2917185622, 1627640182]) {
    const f = part(id)
    assert.equal(select(f, f.loadGeometry(), spec.bin), undefined)
  }
  assert.equal(select(court, court.loadGeometry(), 0), undefined)
  assert.ok(position.every(Number.isFinite) && index.length / 3 <= 12000)
  assert.equal(distance([11.65, 50, 12], [0, -1, 0]), Infinity)
  for (const x of [-9, 33.73]) {
    const ridge = 50 - distance([x, 50, 10], [0, -1, 0])
    assert.ok(Math.abs(ridge - 26.55) < 0.002)
  }
})

test('455 Madison: all five deep arches turn above the impost; paired upper lights split at the pier', () => {
  const depth = (x, y) => distance([x, y, 6], [0, 0, -1]) - 6
  for (const x of [5.13, 8.39, 11.65, 14.91, 18.17]) {
    assert.ok(Math.abs(depth(x + 0.1, 6.1) - 0.66) < 0.002)
    assert.ok(Math.abs(depth(x + 0.1, 6.87)) < 0.002)
  }
  for (const x of [10.78, 12.52]) assert.ok(Math.abs(depth(x, 15.88) - 0.21) < 0.002)
  assert.ok(Math.abs(depth(11.65, 15.88)) < 0.002)
})

test('455 Madison: court controls place arch crowns and upper openings within four preview pixels', () => {
  const { marks, frontControlsPx } = spec.sources[0]
  const [a, b, c, d] = frontControlsPx.map(([x, y]) => new Vector3(x, y, 1))
  const scales = c.applyMatrix3(new Matrix3().set(b.x, d.x, a.x, b.y, d.y, a.y, 1, 1, 1).invert())
  a.multiplyScalar(-scales.z)
  b.multiplyScalar(scales.x).sub(a)
  d.multiplyScalar(scales.y).sub(a)
  for (const [x, y, i, j] of marks) {
    const p = a.clone().addScaledVector(b, x / (length * TILE / 4096))
      .addScaledVector(d, (spec.fit.eave - y) / (spec.fit.eave - 0.65))
    assert.ok(Math.hypot(p.x / p.z - i, p.y / p.z - j) < 4)
  }
})

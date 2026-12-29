import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1035712.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1035712))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1035712)(m)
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

test('one nominated polygon, finite mesh under the individual budget', () => {
  assert.ok(index.length > 0 && index.length / 3 <= 12000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
})

test('52nd Street: laser roof steps and recessed upper lights', () => {
  near(top(10, 3).y, 30.67)
  near(top(4, 7).y, 33.91)
  near(top(3, 12).y, 23.39)
  near(top(3, 21).y, 30.22)
  near(front(19.37, 3).z, -0.32)
  near(front(19.18, 7.27).z, 0.17)
  for (const x of spec.fit.centers) {
    near(front(x, 11.2).z, -0.32)
    near(front(x, 14.27).z, 0.54)
    near(front(x, 25.1).z, -0.32)
  }
})

test('six arch crowns and gable tips project within six pixels of the photograph', () => {
  const { archCrownsPx, hoodPeaksPx } = spec.sources[0]
  for (const [i, center] of spec.fit.centers.entries()) {
    for (const [height, depth, [u, v]] of [[22.35, 0, archCrownsPx[i]], [14.67, 0.51, hoodPeaksPx[i]]]) {
      const p = points.find(p => p.distanceTo(new Vector3(center, height, depth)) < 0.002)
      assert.ok(p)
      // Compare on the elevation plane, not the depth of the projecting cap.
      const { x, y } = p
      const w = 1 + 0.03217625 * x + 0.00507183 * y
      const dx = (22.3461 * x + 0.75305 * y + 19) / w - u
      const dy = (20.7436 * x - 31.23308 * y + 777) / w - v
      assert.ok(Math.hypot(dx, dy) < 6, `${i}: ${dx}, ${dy}`)
    }
  }
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1004263.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1004263))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1004263)(m)
const { position, index, detail } = m.pack()
const [a, b] = [spec.ring[0], spec.ring[5]]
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
const top = (x, d) => probe([x, 70, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.004, `${a} vs ${b}`)

test('Clinton shoulders, two roof planes, low rear and stone stair remain distinct', () => {
  assert.ok(position.every(Number.isFinite) && index.length < 36000)
  near(top(2.1, 1).y, 12.23)
  near(top(7.8616, 10).y, 14.59)
  near(top(2.1116, 10).y, 14.59 - 5.75 * 0.702)
  near(top(11.1116, 10).y, 14.59 - 3.25 * 0.698)
  near(top(7, 23).y, 6.98)
  near(top(7.7, -1.1).y, 2.5 - 8 / 6)
  assert.ok(front(11.9, 3.68).kind > 9.125)
})

test('inclined awning follows the entrance photograph, not a level slab', () => {
  near(top(13.17, -1.505).y, 2.84)
  const target = spec.sources[0].controlsPx.awningFrontLeftRightCrown
  for (const [i, x] of [12.393, 13.947, 13.17].entries()) {
    const point = points.find(p => Math.abs(p.x - x) < 0.001 && Math.abs(p.z - 3.01) < 0.001 && Math.abs(p.y - (i === 2 ? 3.12 : 2.38)) < 0.001)
    const v = point.clone().sub(new Vector3(17.413, 1.6, 5.377))
    v.applyAxisAngle(new Vector3(0, 1, 0), -0.867)
    v.applyAxisAngle(new Vector3(1, 0, 0), 0.00984)
    v.applyAxisAngle(new Vector3(0, 0, 1), -0.03284)
    const [u, y] = target[i]
    assert.ok(Math.hypot(480 - 991 * v.x / v.z - u, 360 + 991 * v.y / v.z - y) < 9)
  }
})

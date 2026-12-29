import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1080842.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1080842))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1080842)(m)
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
const front = (x, y, z = 4) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 40, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('225 West 44th: stepped rear, low western strip and raised perimeter over flatter roof', () => {
  assert.ok(index.length < 36000 && position.every(Number.isFinite) && detail.every(Number.isFinite))
  near(top(8, 10).y, 21.96)
  near(top(8, 29).y, 20.73)
  near(top(21, 27).y, 25.16)
  near(top(-2, 14).y, 13.1)
  near(top(8, 2.82).y, 23.25)
  near(top(19, -3.8).y, 4.06)
  near(top(31.4, 10).y, 18.95)
  near(top(32.12, 10).y, 4.57)
})

test('street triplets, projecting keystones, arch soffits and corner entry sit in separate planes', () => {
  for (const x of [6.4, 7.92, 9.35, 13.03, 14.56, 16.07, 19.47, 21.07, 22.45]) {
    assert.equal(front(x, 16.55).kind, 9.375)
    near(front(x, 16.55).z, 0.065)
    near(front(x, 20.16).z, 0.37)
  }
  for (const x of [8.83, 13.4, 17.97]) {
    near(front(x, 7.16).z, 0.61)
    near(front(x, 6.47).z, 0.15)
  }
  const diagonal = probe([33, 5.55, 2.66], [-Math.SQRT1_2, 0, -Math.SQRT1_2])
  assert.ok(diagonal.x > 29.6 && diagonal.x < 29.8)
})

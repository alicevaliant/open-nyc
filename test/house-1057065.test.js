import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1057065.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1057065))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1057065)(m)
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
const top = (x, d) => probe([x, 120, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('1057065 production match packs finite mesh within individual budget', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length > 0 && index.length <= 36000, `${index.length/3} triangles`)
})

test('250 Riverside Drive: separated wings under same flat roof, three raised masses', () => {
  near(top(2,4).y,30.88)
  near(top(3,24).y,30.88)
  near(top(18.6,20).y,33.9)
  near(top(20,17).y,36.96)
  near(top(27,17).y,36.5)
  assert.equal(top(5,15),undefined)
})

test('97th Street paired lights, tiered balconies and the bridged passage on Riverside Drive', () => {
  for (const x of [2.25,3.47]) near(front(x,12.65).kind,9.375)
  near(front(2.75,12.65).kind,0)
  near(front(2.25,9.57).z,0.61)
  const west = y => probe([-9,y,-15],[1,0,0])
  assert.ok(west(4).x > 13)
  assert.ok(west(7.18).x < -2)
})

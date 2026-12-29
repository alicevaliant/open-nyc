import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/2057862.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 2057862))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 2057862)(m)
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
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.004, `${a} vs ${b}`)

test('2057862: packed geometry is finite and nondegenerate', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 36000)
  for (let i = 0; i < index.length; i += 3) {
    const t = new Triangle(points[index[i]], points[index[i+1]], points[index[i+2]])
    assert.ok(t.getArea() > 1e-9)
  }
})

test('Lisanti Chapel: the gated door stands between two barred lancets', () => {
  for (const x of [0.865,3.865]) {
    near(front(x,2.2).z,0.116)
    near(front(x+0.04,2.2).z,0.021)
    near(front(x,1.65).z,0.196)
  }
  near(front(2.36,1.02).z,0.116)
  near(front(2.58,1.02).z,0.059)
  near(front(2.36,4.65).z,0.123)
  near(top(2.56,-0.61).y,0.16)
  near(top(2.56,-0.38).y,0.32)
  assert.equal(top(2.56,-0.8),undefined)
})

test('Lisanti Chapel: open bellcote rises above a tapered pitched roof', () => {
  near(top(2.36,0.106).y,7.96)
  near(front(2.36,6.028).z,0.049)
  near(front(2.725,6.45).z,0.05)
  assert.equal(front(2.15,6.43),undefined)
  near(top(2.53,4.515).y,6.195)
  assert.ok(top(0.53,3).y<4.7)
  assert.ok(top(4.21,3).y<4.95)
  assert.equal(top(0.125,6.35),undefined)
})

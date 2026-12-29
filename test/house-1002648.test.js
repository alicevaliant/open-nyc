import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1002648.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1002648))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1002648)(m)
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
const top = (x, d) => probe([x, 80, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)


test('1002648 stays under the illustrated mesh budget without degenerate triangles', () => {
  assert.ok(index.length <= 12000 * 3)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9)
  }
})

test('Baxter Street: the two nave slopes end above unequal side roofs', () => {
  near(top(2, 18).y, 17.739)
  near(top(5.95, 10).y, 19.8641)
  near(top(9, 10).y, 18.209)
  near(top(-2, 15).y, 11.48)
  near(top(14, 15).y, 15.446)
  near(top(15, 6).y, 17.795)
  assert.equal(top(-5, 10), undefined)
  assert.equal(top(17, 10), undefined)
})

test('Baxter: stepped wings carry three ranks of paired recessed lights', () => {
  for (const [axis, depth] of [[-2.955, 1.38], [14.757, 1.67]]) {
    for (const y of [9.2, 12.15, 15.36]) {
      for (const dx of [-0.49, 0.69]) {
        const hit = front(axis + dx, y)
        assert.ok(hit.kind > 9.125)
        near(hit.z, depth - 0.225)
      }
      assert.ok(front(axis, y).z > depth)
    }
  }
  near(front(2.55, 11.31).z, -0.25)
  near(front(9.63, 11.31).z, -0.25)
  near(front(6, 2.11).z, -0.287)
  near(front(6, 21.12).z, 0.012)
})

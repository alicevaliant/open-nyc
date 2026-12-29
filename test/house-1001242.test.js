import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1001242.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1001242))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1001242)(m)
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
const top = (x, d) => probe([x, 150, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('Nassau: one ground part; no rebuilt inner block or mechanical stack', () => {
  assert.ok(index.length > 0 && index.length <= 3 * 12000)
  for (const part of features(tile.building)) {
    if ([3712509892,3712509902,3712509912,3712509922].includes(part.id)) {
      assert.equal(match(part,part.loadGeometry(),spec.bin),undefined)
    }
  }
  near(top(4,7).y,42.39)
  near(top(21,5).y,42.39)
  near(top(28,24).y,42.68)
  assert.ok(points.every(p => p.y < 43))
})

test('Nassau: cast profile, recessed panes, arched opening and curved corner', () => {
  const {levels,nassau} = spec.fit
  for (const x of nassau) {
    const glass = front(x + 0.25,levels[3] + 1)
    near(glass.z,-0.29)
    near(glass.kind,9.375)
    near(front(x,levels[5] - 0.1).z,0.6)
  }
  near(front(9.77,7.37).kind,9.375)
  near(front(10.8,7.37).z,0)
  assert.ok(front(0.43,23.8).z < -0.22)
})

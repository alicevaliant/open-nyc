import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { Batch, decode, features } from '../../../src/tiles.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/1077229.json' with { type: 'json' }

const data = readFileSync(new URL('../../../public/harbor/14-4824-6159.gz', import.meta.url))
const tile = decode(gunzipSync(data))
const match = studiesFor('4824,6159')
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1077229))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const batch = new Batch()
match(feature, rings, 1077229)(batch)
const { position, index } = batch.pack()
const vertices = []
const theta = Math.atan2(16, -6)
for (let i = 0; i < position.length; i += 3) {
  vertices.push(new Vector3(position[i] - 3906*TILE/4096, position[i+1] + 0.68,
    position[i+2] + 1302*TILE/4096).applyAxisAngle(new Vector3(0, 1, 0), theta))
}
function surface(x, y, depth = false) {
  const ray = depth ? new Ray(new Vector3(x, 25, -y), new Vector3(0,-1,0))
    : new Ray(new Vector3(x, y, 2), new Vector3(0,0,-1))
  const hit = new Vector3()
  let level = -Infinity
  for (let i = 0; i < index.length; i += 3) {
    if (ray.intersectTriangle(vertices[index[i]], vertices[index[i+1]], vertices[index[i+2]], false, hit))
      level = Math.max(level, depth ? hit.y : hit.z)
  }
  return level
}
function near(a, b) {
  assert.ok(Math.abs(a - b) < 0.001, `${a} expected near ${b}`)
}

test('Ridge: spread and folded grilles flank the recessed entrance without covering the south shop', () => {
  assert.ok(index.length / 3 < 12000)
  near(surface(0.13, 0.995), 0.195)
  near(surface(0.13, 1.23), 0.03)
  near(surface(0.4, 0.67), 0.219)
  near(surface(2.26, 1.47), -0.29)
  near(surface(2.51, 1.47), 0.128)
  near(surface(2.26, 0.12), 0.53)
  for (const x of [3.25, 5.24, 7.24]) near(surface(x, 1.8), 0)
})

test('Ridge: measured fall to rear, raised central enclosure', () => {
  near(surface(1, 1, true), 15.164)
  near(surface(1, 15, true), 14.015)
  near(surface(3, 8, true), 16.97)
})

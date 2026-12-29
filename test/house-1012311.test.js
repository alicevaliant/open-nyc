import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1012311.json' with { type: 'json' }

test('185 Tenth: portal, wheel, crest and low outer aisle only', () => {
  const url = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
  const { building } = decode(gunzipSync(readFileSync(url)))
  const feature = [...features(building)].find(f => f.id === spec.feature)
  const select = studiesFor(spec.tile.join(','))
  const m = new Batch()
  select(feature, feature.loadGeometry(), spec.bin)(m)
  const { position, index } = m.pack()
  assert.ok(index.length > 0 && index.length <= 36000)
  const [[x, z], [x1, z1]] = spec.ring, len = Math.hypot(x1 - x, z1 - z)
  const u = (x1 - x) / len, v = (z1 - z) / len
  const points = []
  for (let i = 0; i < position.length; i += 3) {
    const dx = position[i] - x * TILE / 4096, dz = position[i + 2] - z * TILE / 4096
    points.push(new Vector3(dx * u + dz * v, position[i + 1] + 0.68, dz * u - dx * v))
  }
  const depth = (x, y) => {
    const r = new Ray(new Vector3(x, y, 5), new Vector3(0, 0, -1)), p = new Vector3()
    let hit = -Infinity
    for (let i = 0; i < index.length; i += 3) {
      if (r.intersectTriangle(points[index[i]], points[index[i+1]], points[index[i+2]], false, p))
        hit = Math.max(hit, p.z)
    }
    return hit
  }
  const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 0.002, `${actual} vs ${expected}`)
  near(depth(6.6, 9.08), 0.75)
  near(depth(6.6, 11), 0.78)
  near(depth(6.6, 6.12), 1.47)
  near(depth(6.6, 0.11), 2.31)
  near(Math.max(...points.map(p => p.y)), 17.7)
  near(Math.max(...points.filter(p => p.z < -5).map(p => p.y)), 6.38)
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { classifyRings } from '@mapbox/vector-tile'
import { Ray, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1000810.json' with { type: 'json' }

test('71 Broadway: retained slots, arched storey and interface below upper parts', () => {
  const url = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
  const { building } = decode(gunzipSync(readFileSync(url)))
  const feature = [...features(building)].find(f => f.id === spec.feature)
  const select = studiesFor(spec.tile.join(','))
  const m = new Batch()
  const matches = classifyRings(feature.loadGeometry())
    .map(rings => select(feature, rings, spec.bin)).filter(Boolean)
  assert.equal(matches.length, 1)
  matches[0](m)
  const { position, index } = m.pack()
  assert.ok(index.length > 0 && index.length <= 36000)
  const [[x, z], [x1, z1]] = spec.ring, len = Math.hypot(x1 - x, z1 - z)
  const u = (x1 - x) / len, v = (z1 - z) / len
  const points = []
  for (let i = 0; i < position.length; i += 3) {
    const dx = position[i] - x * TILE / 4096, dz = position[i + 2] - z * TILE / 4096
    points.push(new Vector3(dx * u + dz * v, position[i + 1] + 0.68, dz * u - dx * v))
  }
  const depth = (x, y, rector = false) => {
    const p = new Vector3()
    const [x2, z2] = spec.ring[2]
    const dx = x2 - x1, dz = z2 - z1
    const axis = rector
      ? new Vector3(dx * u + dz * v, 0, dz * u - dx * v).normalize()
      : new Vector3(1, 0, 0)
    const out = new Vector3(-axis.z, 0, axis.x)
    const origin = new Vector3(rector ? len * TILE / 4096 : 0, y, 0)
    origin.addScaledVector(axis, x).addScaledVector(out, 5)
    const r = new Ray(origin, out.negate())
    let hit = -Infinity
    for (let i = 0; i < index.length; i += 3) {
      if (r.intersectTriangle(points[index[i]], points[index[i+1]], points[index[i+2]], false, p))
        hit = Math.max(hit, 5 - p.distanceTo(origin))
    }
    return hit
  }
  const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 0.002, `${actual} vs ${expected}`)
  // Keep the ground at both Broadway shop slots flush, beneath the belt.
  near(depth(3.8, 2.1), 0)
  near(depth(17, 2.1), 0)
  near(depth(4, 12), 0.088)
  near(depth(4, 20.28), 0.5)
  near(depth(4, 23.6), 0.088)
  near(depth(4, 30.1), 0.088)
  near(depth(4.8, 14.6, true), 0.26)
  for (const x of [13.9, 16.9, 19.9, 22.9]) {
    near(depth(x, 18.72, true), 0.088)
    near(depth(x, 18.85, true), 0.14)
  }
  near(Math.max(...points.map(p => p.y)), 77.68)
})

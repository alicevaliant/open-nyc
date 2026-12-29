import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1016130.json' with { type: 'json' }

test('33 East 17th: exact street part, arched entrance, projecting lights and roof transitions', () => {
  const url = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
  const tile = decode(gunzipSync(readFileSync(url)))
  const match = studiesFor(spec.tile.join(','))
  const feature = [...features(tile.building)].find(f => f.id === spec.feature)
  const rings = feature.loadGeometry().filter(r => match(feature, [r], spec.bin))
  assert.equal(rings.length, 1)
  assert.equal(match(feature, rings, 0), undefined)
  const batch = new Batch()
  match(feature, rings, spec.bin)(batch)
  const { position, index, detail } = batch.pack()
  assert.ok(index.length < 36000 && position.every(Number.isFinite) && detail.every(Number.isFinite))
  const [a, b] = spec.ring
  const angle = Math.atan2(b[1] - a[1], b[0] - a[0])
  const points = []
  for (let i = 0; i < position.length; i += 3) {
    const x = position[i] - a[0] * TILE / 4096, z = position[i+2] - a[1] * TILE / 4096
    points.push(new Vector3(x, position[i+1] + 0.68, z).applyAxisAngle(new Vector3(0, 1, 0), angle))
  }
  function check(x, y, expected, roof = false) {
    const ray = roof ? new Ray(new Vector3(x, 42, -y), new Vector3(0, -1, 0))
      : new Ray(new Vector3(x, y, 4), new Vector3(0, 0, -1))
    const hit = new Vector3()
    let highest = -Infinity
    for (let i = 0; i < index.length; i += 3) {
      if (ray.intersectTriangle(points[index[i]], points[index[i+1]], points[index[i+2]], false, hit))
        highest = Math.max(highest, roof ? hit.y : hit.z)
    }
    assert.ok(Math.abs(highest - expected) < 0.005, `${x}, ${y}: ${highest} vs ${expected}`)
  }
  check(1.98, 4.56, 0.278)
  check(9.11, 9.9, 0.085)
  check(10.3, 14, 1.4016)
  check(10.3, 19, 1.4016)
  check(10.9 - .96 * (1.28 + 1.65 * Math.SQRT1_2), 14, .96 * 1.46 * Math.SQRT1_2)
  check(10, 0.5, 31.75, true)
  check(14, 2.5, 33.96, true)
  check(14, 10, 34.6445, true)
})

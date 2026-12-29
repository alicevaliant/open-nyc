import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1048402.json' with { type: 'json' }

test('152 East 94th: curved canopy over the inner entrance and unequal stepped shoulders', () => {
  const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
  const layers = decode(gunzipSync(readFileSync(file)))
  const feature = [...features(layers.building)].find(f => f.id === spec.feature)
  const select = studiesFor(spec.tile.join(','))
  const rings = feature.loadGeometry().filter(r => select(feature, [r], spec.bin))
  assert.equal(rings.length, 1)
  assert.equal(select(feature, rings, 0), undefined)
  const batch = new Batch()
  select(feature, rings, spec.bin)(batch)
  const { position, index, detail } = batch.pack()
  assert.ok(index.length / 3 < 12000 && position.every(Number.isFinite) && detail.every(Number.isFinite))
  const [[x, z], [r, s]] = spec.ring
  const points = []
  for (let i = 0; i < position.length; i += 3) {
    const v = new Vector3(position[i] - x * TILE / 4096, position[i + 1] + 0.68, position[i + 2] - z * TILE / 4096)
    points.push(v.applyAxisAngle(new Vector3(0, 1, 0), Math.atan2(s - z, r - x)))
  }
  function probe(origin, dir) {
    const ray = new Ray(new Vector3(...origin), new Vector3(...dir))
    const p = new Vector3()
    let distance = Infinity, hit
    for (let i = 0; i < index.length; i += 3) {
      if (ray.intersectTriangle(points[index[i]], points[index[i + 1]], points[index[i + 2]], false, p)) {
        const d = ray.origin.distanceTo(p)
        if (d < distance) {
          hit = { z: p.z, y: p.y, kind: detail[3 * index[i] + 2] }
          distance = d
        }
      }
    }
    return hit
  }
  const front = (u, y) => probe([u, y, 6], [0, 0, -1])
  const roof = (u, d) => probe([u, 60, -d], [0, -1, 0]).y
  const near = (a, b) => assert.ok(Math.abs(a - b) < 0.01, `${a} vs ${b}`)
  near(roof(2, 4), 27.46)
  near(roof(11.3, 0.83), 33.31)
  near(roof(28, 21.6), 33.31)
  near(roof(12, 8), 36.73)
  near(roof(32, 7), 36.73)
  near(roof(22, 13), 42.01)
  near(roof(22, 18), 45.06)
  near(roof(21.82, -1.2), 3.27)
  near(front(21.3, 1.68).z, -8.735)
  // Four narrow outer lights and two triples stop at different terraces.
  for (const x of [1.52, 2.87, 4.55, 5.9, 8.56, 12.49, 15.56]) {
    const sash = front(x, 23.81)
    near(sash.z, -0.163)
    assert.equal(sash.kind, 9.375)
  }
  near(front(4.55, 23.54).z, 0.238)
  near(front(3.55, 23.54).z, 0)
  assert.equal(front(1.52, 32.26), undefined)
  near(front(12.49, 32.26).z, -0.423)
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseFeature, meshProbe, outwardPoints, packHouse } from '../../../support/house-mesh.js'
import { Ray, Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { Batch } from '../../../src/tiles.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/1012311.json' with { type: 'json' }

test('185 Tenth: portal, wheel, crest and low outer aisle only', () => {
  const feature = loadHouseFeature(spec)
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
  const center = len * TILE / 8192
  for (let i = 0; i < 16; i++) {
    const angle = (i + 0.5) * Math.PI / 8
    const petal = r => depth(center + 0.97 * r * Math.cos(angle), 9.08 + r * Math.sin(angle))
    near(petal(1.35), 0.75) // glass
    near(petal(1.46), 0.82) // arched stone joining adjacent shafts
  }
  for (const x of [3.93, 9.27]) {
    near(depth(x, 9), 0.635)
    near(depth(x + 0.28, 9), 0.78)
    assert.ok(depth(x, 10.65) > 0.8)
  }
  near(depth(6.6, 6.12), 1.47)
  near(depth(6.6, 0.11), 2.31)
  near(Math.max(...points.map(p => p.y)), 17.7)
  near(Math.max(...points.filter(p => p.z < -5).map(p => p.y)), 6.38)
})

test('185 Tenth: first West 21st opening and door sit behind their stone surrounds', () => {
  const feature = loadHouseFeature(spec)
  const draw = studiesFor(spec.tile.join(','))(feature, feature.loadGeometry(), spec.bin)
  const { position, index, detail } = packHouse(draw, spec)
  const [corner, , , rear] = spec.ring
  const w = Math.hypot(corner[0] - rear[0], corner[1] - rear[1]) * TILE / 4096
  const probe = meshProbe(outwardPoints(position, [rear, corner]), index, detail)
  const depth = (back, y) => probe([w - back, y, 2], [0, 0, -1]).z
  assert.ok(depth(0.6, 2) + 0.15 < depth(1.8, 2))
  assert.ok(depth(4, 4.8) + 0.12 < depth(4, 5.1))
  assert.ok(depth(4, 4.8) + 0.12 < depth(4.63, 4))
  const soffit = probe([w - 4, 4.8, 0.1], [0, 1, 0])
  assert.ok(Math.abs(soffit.y - 4.99) < 0.002)
  assert.ok(Math.abs(depth(7, 3)) < 0.002) // no repeats beyond the photo
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { assertTriangleAreas, loadHouseFeature } from '../../../support/house-mesh.js'
import { Ray, Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { Batch } from '../../../src/tiles.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/4315254.json' with { type: 'json' }

test('Jamaica: unequal towers and raised ridge above recessed arched lights', () => {
  const feature = loadHouseFeature(spec)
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
  assertTriangleAreas(points, index, 1e-7)
  function probe(origin, dir) {
    const ray = new Ray(new Vector3(...origin), new Vector3(...dir))
    const p = new Vector3()
    let distance = Infinity, hit
    for (let i = 0; i < index.length; i += 3) {
      if (ray.intersectTriangle(points[index[i]], points[index[i + 1]], points[index[i + 2]], false, p)) {
        const d = ray.origin.distanceTo(p)
        if (d < distance) {
          hit = { x: p.x, z: p.z, y: p.y, kind: detail[3 * index[i] + 2] }
          distance = d
        }
      }
    }
    return hit
  }
  const front = (u, y) => probe([u, y, 6], [0, 0, -1])
  const roof = (u, d) => probe([u, 60, -d], [0, -1, 0]).y
  const near = (a, b) => assert.ok(Math.abs(a - b) < 0.01, `${a} vs ${b}`)
  near(roof(3, 5), 23.92)
  near(roof(19, 6), 17.53)
  near(roof(0.59, 2.63), 27.82)
  near(roof(17.59, 4.22), 20.78)
  near(roof(11.4, 16), 15.27)
  near(roof(11.29, 38), 12.34)
  for (const x of [8.94, 13.8]) near(front(x, 2.35).z, -4.94)
  for (const x of [7.64, 11.42, 15.07]) {
    near(front(x, 7.04).z, -4.94)
    assert.equal(front(x, 7.04).kind, 9.375)
  }
  near(front(3.13, 15.5).z, -2.328)
  near(front(19.22, 13.1).z, -4.1)

  // Look across the nave: the return is cut through to glass, with a
  // raised surround and the same transom height as its street companion.
  const side = (y, z) => probe([16.7, y, z], [1, 0, 0])
  assert.equal(side(13.1, -5.98).kind, 9.375)
  near(side(13.1, -5.98).x, 17.34)
  near(side(13.41, -5.98).x, 17.22)
  near(side(13.1, -5.27).x, 17.02)
  near(side(13.1, -4.96).x, 17.08)
  for (const x of [2.25, 3.13, 4.01]) {
    for (let i = 0; i < 12; i++) {
      near(front(x, 18.23 + i * 0.32).z, -2.38)
      near(front(x, 18.4 + i * 0.32).z, -2.6)
    }
  }
  near(front(11.38, 5.05).z, -4.4)
  near(front(11.38, 4.33).z, -4.52)
  near(front(11.38, 3.6).z, -4.68)
  const tread = (x, z) => probe([x, 3, z], [0, -1, 0]).y
  for (const x of [8.24, 10.17, 13.08, 15.31]) {
    near(tread(x, -0.9), 1.64)
    near(tread(x, 0.6), 0.92)
    near(tread(x + 0.1, 0.6), 0.115)
  }
})

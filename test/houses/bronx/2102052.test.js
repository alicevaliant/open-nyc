import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseTile, packHouse, assertTriangleAreas, meshProbe, outwardPoints } from '../../../support/house-mesh.js'
import { Ray, Vector3 } from 'three'
import { classifyRings } from '@mapbox/vector-tile'
import { TILE } from '../../../src/geo.js'
import { studiesFor } from '../../../src/study.js'
import { draw } from '../../../src/houses/bronx/2102052.js'
import spec from '../../../surveys/2102052.json' with { type: 'json' }

const { position, index, detail } = packHouse(draw, spec)
const [[x0, z0], [x1, z1]] = spec.ring
const span = Math.hypot(x1 - x0, z1 - z0), u = (x1 - x0) / span, v = (z1 - z0) / span
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - x0 * TILE / 4096, z = position[i + 2] - z0 * TILE / 4096
  points.push(new Vector3(u * x + v * z, position[i + 1] + 0.68, u * z - v * x))
}

function probe(origin, dir) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...dir)), p = new Vector3()
  let distance = Infinity, hit
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, p)) continue
    const d = ray.origin.distanceToSquared(p)
    if (d < distance) {
      distance = d
      hit = { y: p.y, z: p.z, kind: detail[3 * a + 2] }
    }
  }
  return hit
}
const front = (x, y) => probe([x, y, 6], [0, 0, -1])
const above = (x, d) => probe([x, 52, -d], [0, -1, 0])
const near = (v, expected) => assert.ok(Math.abs(v - expected) < 0.003, `${v} vs ${expected}`)

test('Walsh Library: only the exact street polygon selects the illustrated mesh', () => {
  const key = spec.tile.join('-'), study = studiesFor(spec.tile.join(','))
  const { building } = loadHouseTile(key)
  let matches = 0
  for (let i = 0; i < building.length; i++) {
    const f = building.feature(i)
    if (f.id !== spec.feature) continue
    for (const rings of classifyRings(f.loadGeometry())) {
      if (!study(f, rings, spec.bin)) continue
      matches++
      assert.equal(study(f, rings, 0), undefined)
      rings[0][1].x++
      assert.equal(study(f, rings, spec.bin), undefined)
    }
  }
  assert.equal(matches, 1)
  assert.ok(index.length <= 12000 * 3)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-8)
})

test('The corner curtain has eight lights, a green spandrel and a separate clerestory', () => {
  for (let i = 0; i < 8; i++) {
    const x = 2.01 + (i + 0.5) * 5.95 / 8
    assert.equal(front(x, 11).kind, 9.375)
    assert.equal(front(x, 16).kind, 9.375)
    near(front(x, 9.8).z, 0.059)
    near(front(x, 13.61).z, 0.47)
  }
  near(front(0.4, 11.21).z, 0.632)
  near(front(9.5, 11.21).z, 0.632)
})

test('Open crown over three roof levels and the lower curved wing', () => {
  near(above(5, 3).y, 18.88)
  near(above(6, 61).y, 14.77)
  near(above(17, 12).y, 23.56)
  near(above(5.8, 24.5).y, 29.66)
  near(above(5.8, 17.5).y, 40.95)
  assert.equal(front(5.8, 34).kind, 0)
  assert.equal(front(3.25, 34), undefined)
  assert.ok(front(3.25, 37.32))
})

test('Seven lights in each bright flanking clerestory', () => {
  for (const edge of [3, 35]) {
    const [a, b] = spec.ring.slice(edge, edge + 2)
    const width = Math.hypot(b[0] - a[0], b[1] - a[1]) * TILE / 4096
    const cast = meshProbe(outwardPoints(position, [a, b]), index, detail)
    const clerestory = (i) => cast([width / 2 + (i - 3.5) * 6.12 / 7, 16, 2], [0, 0, -1])
    for (let i = 0; i < 7; i++) {
      assert.equal(clerestory(i + 0.5).kind, 9.375)
      if (i) near(clerestory(i).z, 0.134)
    }
  }
})

test('Paired lower openings behind pale dividers, wider top lights and gaps between roof posts', () => {
  for (const [edge, posts] of [[5, [10.9, 17.7, 25.1]], [33, [10.4]]]) {
    const [a, b] = spec.ring.slice(edge, edge + 2)
    const width = Math.hypot(b[0] - a[0], b[1] - a[1]) * TILE / 4096
    const cast = meshProbe(outwardPoints(position, [a, b]), index, detail)
    // Read along each return from the projecting corner bay outward.
    const at = (s, y) => cast([edge === 5 ? s : width - s, y, 2], [0, 0, -1])
    for (const post of posts) near(at(post, 20).z, 0.33)
    const center = edge === 5 ? 14.3 : 6.67
    for (const y of [2, 6, 11]) {
      for (const side of [-1, 1]) {
        const pane = at(center + side * 1.2, y)
        assert.equal(pane.kind, 9.375)
        assert.ok(pane.z < at(center, y).z - 0.23)
      }
      near(at(center + 2.8, y).z, 0.33)
    }
    assert.equal(at(center + 2.8, 16).kind, 9.375)
    near(at(center + 1, 20.26).z, 0.15)
    assert.ok((at(center + 1, 19.6)?.z ?? -Infinity) < -1)
  }
})

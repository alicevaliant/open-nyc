import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseTile, assertTriangleAreas } from '../../../support/house-mesh.js'
import { Ray, Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { Batch, features } from '../../../src/tiles.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/2028890.json' with { type: 'json' }

const tile = loadHouseTile(spec.tile.join('-'))
const locate = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => locate(feature, [r], spec.bin))
const m = new Batch()
locate(feature, rings, spec.bin)(m)
const { index, position, detail } = m.pack()
const [a, b] = [[27090, -29453], [27185, -29466]]
const theta = Math.atan2(b[1] - a[1], b[0] - a[0])
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
  points.push(new Vector3(x, position[i + 1] + 0.68, z).applyAxisAngle(new Vector3(0, 1, 0), theta))
}

function probe(origin, direction) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...direction)), p = new Vector3()
  let distance = Infinity, result
  for (let i = 0; i < index.length; i += 3) {
    if (!ray.intersectTriangle(points[index[i]], points[index[i + 1]], points[index[i + 2]], false, p)) continue
    if (ray.origin.distanceTo(p) >= distance) continue
    distance = ray.origin.distanceTo(p)
    result = { x: p.x, y: p.y, d: -p.z, kind: detail[index[i] * 3 + 2] }
  }
  return result
}
const front = (x, y) => probe([x, y, 3], [0, 0, -1])
const roof = (x, d) => probe([x, 100, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.003, `${a} vs ${b}`)

test('2028890: dispatch one mapped part and pack a finite, nondegenerate shell', () => {
  assert.equal(rings.length, 1)
  assert.equal(locate(feature, rings, 0), undefined)
  assert.equal(locate(feature, [rings[0].slice(1)], spec.bin), undefined)
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})

test('Parkchester high hall: ribbon drops over the axis, with separate round light and real reveals', () => {
  for (const x of [16.6, 21.2, 24.6, 32, 37.2]) near(front(x, 6.89).kind, 9.375)
  for (const x of [20.97, 21.94]) near(front(x, 6.2).kind, 9.375)
  for (const x of [20, 23.3, 34.2, 38.3]) near(front(x, 6.2).kind, 0)
  assert.ok(front(23.3, 6.9).d - front(23.3, 6.45).d > 0.18)
  for (const x of [2, 17, 29, 41]) near(roof(x, 15).y, 8.955)
  near(roof(21, 23).y, 8.955)
  assert.equal(roof(21, 10), undefined)
})

test('Parkchester: the dropped pair is bisected below the shoulder rails, even across the bend', () => {
  for (const x of [21, 21.7, 22.2]) {
    near(front(x, 6.77).kind, 0)
    near(front(x, 7.15).kind, 9.375)
    assert.ok(front(x, 7.15).d - front(x, 6.77).d > 0.09)
  }
  for (const x of [19.6, 30.4]) {
    near(front(x, 6.77).kind, 9.375)
    near(front(x, 7.15).kind, 0)
  }
  // The two inward offsets used to part at the second facet joint.
  for (const x of [21.81, 21.82]) near(front(x, 6.2).kind, 9.375)
})

test('Parkchester: the lower course runs into the round light and a ledge separates fascia from blades', () => {
  for (const x of [36.23, 38.17]) assert.ok(front(x, 6.5).d < front(x, 3).d - 0.03)
  assert.ok(front(26, 7.83).d - front(26, 7.99).d > 0.05)
})

test('Parkchester: project controls on the four actual facets into the source preview', () => {
  const [cx, cd, ch, turn, pitch, roll, focal] = spec.fit.camera
  const [t, p, r] = [turn, pitch, roll].map(v => v * Math.PI / 180)
  for (const [x, y, u, v] of spec.sources[0].marksPx) {
    const dx = x - cx, dd = front(x, 3).d - cd, dy = y - ch
    const side = dx * Math.cos(t) - dd * Math.sin(t), along = dx * Math.sin(t) + dd * Math.cos(t)
    const height = along * Math.sin(p) - dy * Math.cos(p)
    const scale = focal / (along * Math.cos(p) + dy * Math.sin(p))
    const px = 480 + scale * (side * Math.cos(r) - height * Math.sin(r))
    const py = 360 + scale * (side * Math.sin(r) + height * Math.cos(r))
    assert.ok(Math.hypot(u - px, v - py) < 4, `${x}, ${y}: ${px}, ${py}`)
  }
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseTile, assertTriangleAreas } from '../../../support/house-mesh.js'
import { classifyRings } from '@mapbox/vector-tile'
import { Ray, Vector3 } from 'three'
import { Batch, features } from '../../../src/tiles.js'
import { TILE } from '../../../src/geo.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/4458851.json' with { type: 'json' }

const layers = loadHouseTile('4831-6158')
const feature = [...features(layers.building)].find((f) => f.id === spec.feature)
const select = studiesFor(spec.tile.join(','))
const rings = classifyRings(feature.loadGeometry()).find((part) => select(feature, part, spec.bin))
const mesh = new Batch()
select(feature, rings, 4458851)(mesh)
const { position, index, detail, tint } = mesh.pack()
const points = []
const [[x0, z0], [x1, z1]] = spec.ring
const span = Math.hypot(x1 - x0, z1 - z0)
const u = (x1 - x0) / span, v = (z1 - z0) / span
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - (x0 * TILE) / 4096
  const z = position[i + 2] - (z0 * TILE) / 4096
  points.push(new Vector3(x * u + z * v, position[i + 1] + 0.9, x * v - z * u))
}

function probe(origin, direction) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...direction))
  const p = new Vector3()
  let nearest = Infinity, hit
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, p)) continue
    const distance = ray.origin.distanceTo(p)
    if (distance >= nearest) continue
    hit = { y: p.y, depth: p.z, kind: detail[a * 3 + 2], red: tint[a * 3], green: tint[a * 3 + 1] }
    nearest = distance
  }
  return hit
}
const front = (x, y) => probe([x, y, -5], [0, 0, 1])
const top = (x, depth) => probe([x, 35, depth], [0, -1, 0])
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 0.002, `${actual} vs ${expected}`)

test('52-01 Grand Central Parkway, Queens uses the exact map shell and keeps finite, nondegenerate triangles', () => {
  assert.equal(select(feature, rings, 0), undefined)
  const moved = rings[0].map(({ x, y }) => ({ x: x + 1, y }))
  assert.equal(select(feature, [moved], spec.bin), undefined)
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})

test('Park wall has ten glazed bays and a deeper central recess', () => {
  for (let i = -5; i <= 5; i++) {
    const x = 36 + 5.54 * i
    if (i === 0) {
      near(front(x, 5.89).depth, 1.49)
      near(front(x, 2.6).depth, -0.68)
    } else {
      near(front(x, 6.8).depth, 0.38)
      assert.equal(front(x, 6.8).kind, 9.25)
    }
    near(front(x - 2.44, 4.7).depth, 0)
  }
})

test('Park glazing has opposed sloping color boundaries and a dark middle light in the fourth north bay', () => {
  // Toward the entry, the red reaches both below the low rail and above the pale backing.
  const pale = front(13.8, 2.2)
  assert.ok(pale.red < pale.green)
  assert.equal(front(13.8, 4.6).kind, 9.25)
  for (const y of [2.2, 4.6]) {
    const field = front(24.9, y)
    assert.ok(field.red > field.green)
  }
  assert.equal(front(58.16, 4).kind, 9.25)
  for (const x of [56.77, 59.55]) assert.equal(front(x, 4).kind, 0)
})

test('Mullion edges project around a channel and the orange panel has an inset light', () => {
  const divider = 30.46 - 2.09 / 3
  for (const dx of [-0.07, 0.07]) near(front(divider + dx, 4).depth, 0.1)
  near(front(divider, 4).depth, 0.17)
  near(front(divider - 0.07, -0.55).depth, 0.1)
  near(front(36.65, 5.58).depth, 1.59)
  assert.equal(front(36.65, 5.58).kind, 9.25)
  for (const x of [36.35, 36.95]) near(front(x, 5.58).depth, 1.49)
})

test('Set-back shoulder, curved roof, raised strips and scalloped wings', () => {
  near(top(26, 2).y, 10.29)
  near(top(26, 7).y, 13.5)
  near(top(26, 28).y, 15.65 - 0.0067 * 0.68 ** 2)
  for (const x of [9, 34]) near(top(x, 28.5).y, 16.72)
  near(top(35, 50).y, 14.38)
  near(top(76, -3).y, 10.29)
  assert.equal(top(83, -5), undefined)
  assert.equal(top(-10, -5), undefined)
})

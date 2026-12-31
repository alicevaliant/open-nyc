import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseTile } from '../../../support/house-mesh.js'
import { Ray, Vector3 } from 'three'
import { Batch, features } from '../../../src/tiles.js'
import { TILE } from '../../../src/geo.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/1037988.json' with { type: 'json' }

const layers = loadHouseTile('4825-6157')
const selected = studiesFor(spec.tile.join(','))
const feature = [...features(layers.building)].find((f) => f.id === spec.feature)
const rings = feature.loadGeometry()
const batch = new Batch()
selected(feature, rings, spec.bin)(batch)
const { position, index, detail } = batch.pack()
const [[x0, z0], [x1, z1]] = spec.ring
const span = Math.hypot(x1 - x0, z1 - z0)
const u = (x1 - x0) / span, v = (z1 - z0) / span
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - x0 * TILE / 4096, z = position[i + 2] - z0 * TILE / 4096
  points.push(new Vector3(x * u + z * v, x * v - z * u, position[i + 1] + 0.68))
}

function hit(origin, direction) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...direction))
  const p = new Vector3()
  let nearest = Infinity, result
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, p)) continue
    const distance = ray.origin.distanceTo(p)
    if (distance < nearest) {
      nearest = distance
      result = { point: p.clone(), kind: detail[3 * a + 2] }
    }
  }
  return result
}

test('1037988: only the podium dispatches, not either 191 m tower part', () => {
  assert.equal(selected(feature, rings, 0), undefined)
  let retained = 0
  for (const f of features(layers.building)) {
    if (f.id !== 1503899050) continue
    for (const ring of f.loadGeometry()) {
      assert.equal(selected(f, [ring], spec.bin), undefined)
      retained++
    }
  }
  assert.equal(retained, 2)
  assert.ok(index.length < 36000 && position.every(Number.isFinite))
  assert.ok(points.every((p) => p.z < 45.39 && p.y > 1.1))
})

test('1037988: continuous projecting fins, recessed glass and three raised deck groups', () => {
  const front = (x, h) => hit([x, -2, h], [0, 1, 0]).point.y
  assert.ok(Math.abs(front(16.5, 20.5) - 1.41) < 0.003)
  assert.ok(Math.abs(front(16.5, 22.4) - 1.33) < 0.003)
  assert.ok(Math.abs(front(15.71, 20.5) - 1.164) < 0.008)
  for (const [x, d, height] of [[12, 3, 41.9], [30, 11, 41.9], [4, 3.7, 42.98],
    [21, 4.5, 42.93], [31, 22, 45.38]]) {
    const roof = hit([x, d, 60], [0, 0, -1])
    assert.equal(roof.kind, 5)
    assert.ok(Math.abs(roof.point.z - height) < 0.003)
  }
})

test('1037988: two tall avenue rows have paired inset rails; the third returns to plain glass', () => {
  const avenue = (h) => hit([40, 1.3 + 9.5 * 53.57 / 34, h], [-1, 0, 0])
  for (const center of [39.2, 35.46]) {
    const glass = avenue(center)
    assert.equal(glass.kind, 9.375)
    for (const sign of [-1, 1]) {
      assert.equal(avenue(center + sign * 1.22).kind, 9.375)
      const rail = avenue(center + sign * 0.94)
      assert.equal(rail.kind, 0)
      assert.ok(Math.abs(rail.point.x - glass.point.x - 0.065) < 0.003)
    }
  }
  assert.equal(avenue(31.72 + 0.94).kind, 9.375)
  assert.equal(avenue(31.72 + 1.22).kind, 0)
})

test('1037988: the south jamb turns the corner and both lips stand proud of the spandrel', () => {
  const front = (x, h) => hit([x, -2, h], [0, 1, 0]).point.y
  assert.ok(Math.abs(front(33.1, 20.5) - front(32.9, 20.5)) < 0.003)
  const recess = front(16.5, 22.4)
  for (const h of [21.8, 22.9]) assert.ok(recess - front(16.5, h) > 0.05)
})

function project(point) {
  const [x, d, h, az, tilt, roll, f] = spec.sources[0].camera
  const delta = point.clone().sub(new Vector3(x, d, h))
  const right = new Vector3(Math.sin(az), -Math.cos(az), 0)
  const view = new Vector3(Math.cos(az) * Math.cos(tilt), Math.sin(az) * Math.cos(tilt), Math.sin(tilt))
  const up = new Vector3().crossVectors(right, view)
  const a = delta.dot(right), b = delta.dot(up), k = f / delta.dot(view)
  return [250 + k * (a * Math.cos(roll) + b * Math.sin(roll)),
    333.5 + k * (a * Math.sin(roll) - b * Math.cos(roll))]
}

test('1037988: lower pane centers on both packed façades reproject within six pixels', () => {
  for (const [side, row, bay, px, py] of spec.sources[0].marks) {
    const h = 39.2 - row * 3.74
    const pane = side === 'south'
      ? hit([(bay + 0.5) * 33 / 21, -2, h], [0, 1, 0])
      : hit([40, 1.3 + (bay + 0.5) * 53.57 / 34, h], [-1, 0, 0])
    assert.equal(pane.kind, 9.375)
    const [x, y] = project(pane.point)
    const error = Math.hypot(px - x, py - y)
    assert.ok(error < 6, `${side} row ${row}, bay ${bay}: ${error} px`)
  }
})

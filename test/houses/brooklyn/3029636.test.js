import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseTile, assertTriangleAreas } from '../../../support/house-mesh.js'
import { Ray, Vector3 } from 'three'
import { Batch, features } from '../../../src/tiles.js'
import { TILE } from '../../../src/geo.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/3029636.json' with { type: 'json' }

const layer = loadHouseTile(spec.tile.join('-')).building
const match = studiesFor(spec.tile.join(','))
const mesh = new Batch()
let count = 0
for (const feature of features(layer)) {
  if (feature.id !== spec.feature) continue
  for (const ring of feature.loadGeometry()) {
    const draw = match(feature, [ring], spec.bin)
    if (!draw) continue
    assert.equal(match(feature, [ring], -1), undefined)
    count++
    draw(mesh)
  }
}
const { position, index, detail } = mesh.pack()
const [a, b] = spec.ring, angle = Math.atan2(b[1] - a[1], b[0] - a[0])
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
  points.push(new Vector3(x, position[i + 1] + 0.68, z).applyAxisAngle(new Vector3(0, 1, 0), angle))
}

test('3029636: unique map part, finite packed relief under budget', () => {
  assert.equal(count, 1)
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-9, 'collapsed triangle')
})

function probe(origin, dir) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...dir)), p = new Vector3()
  let result, distance = Infinity
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, p)) continue
    const d = ray.origin.distanceTo(p)
    if (d >= distance) continue
    result = { y: p.y, z: p.z, kind: detail[a * 3 + 2] }
    distance = d
  }
  return result
}
const roof = (x, z) => probe([x, 60, z], [0, -1, 0])?.y
const front = (x, y) => probe([x, y, 5], [0, 0, -1])
const near = (value, expected) => assert.ok(Math.abs(value - expected) < 0.003, `${value} vs ${expected}`)

test('Eastern Parkway: terrace rim, stepped penthouse, high housing and court', () => {
  near(roof(16, -0.11), 41.145)
  near(roof(16, -2.04), 39.775)
  near(roof(16, -4.32), 43.035)
  near(roof(5.2, -25.7), 43.035)
  near(roof(20, -15), 51.4)
  near(roof(24, -23), 39.775)
  assert.equal(roof(16, -24), undefined)
  near(roof(15.3, 5.65), 4.965)
  assert.equal(roof(15.3, 6.4), undefined)
})

test('Copley Plaza: thirteen axes, true sash reveals and projecting end balconies', () => {
  for (const x of spec.fit.axes) {
    const pane = front(x, 21.97)
    assert.ok(pane.kind > 9.125)
    near(pane.z, -0.165)
  }
  near(front(10.48, 21.97).z, 0)
  near(front(2.457, 4).z, 0.39)
  near(front(14.94, 1.1).z, -0.33)
  near(front(14.94, 0.46).z, -0.33)
  near(front(2.457, 37.18).z, 0.3)
  near(front(5.548, 37.18).z, 0.123)
})

test('Copley Plaza: fourth-storey surrounds and distinct belt and roof rhythms', () => {
  const [a, b] = spec.ring
  const w = Math.hypot(b[0] - a[0], b[1] - a[1]) * TILE / 4096
  for (const [count, y, block, field] of [[43, 10.3, 0.265, 0.07], [49, 40.78, 0.47, 0.21]]) {
    for (let i = 0; i < count; i++) {
      near(front((i + 0.5) * w / count, y).z, block)
      if (i > 0) near(front(i * w / count, y).z, field)
    }
  }
  near(front(4.05, 11.8).z, 0)
  near(front(spec.fit.axes[1] - 0.64, 11.8).z, 0.095)
  near(front(spec.fit.axes[1] - 0.64, 12.85).z, 0.095)
  near(front(spec.fit.axes[1], 11.8).z, -0.165)
})

test('Eastern Parkway: end pediment and curved hood return back to the recessed field', () => {
  for (const [i, rise] of [[0, 0.155], [8, 0.31 * 0.74]]) {
    const x = spec.fit.axes[i]
    near(front(x + 0.74, 5.6).z, 0.17)
    near(probe([x + 0.495, 6, 0.37], [0, 1, 0]).y, 6.63 + rise)
  }
  near(front(spec.fit.axes[1] + 0.74, 5.6).z, 0)
})

test('Copley Plaza: packed sash centers project within four pixels of held-out readings', () => {
  const { H, axes, rows, holdoutPx } = spec.fit
  const glazing = points.filter((p, i) => detail[3 * i + 2] === 9.375)
  for (const [i, j, u, v] of holdoutPx) {
    const sash = glazing.filter(p => Math.abs(p.x - axes[i]) < 0.7 && Math.abs(p.y - rows[j]) < 1.1)
    assert.equal(sash.length, 8)
    const x = sash.reduce((a, p) => a + p.x, 0) / 8
    const y = sash.reduce((a, p) => a + p.y, 0) / 8
    const scale = H[6] * x + H[7] * y + H[8]
    const dx = (H[0] * x + H[1] * y + H[2]) / scale - u
    const dy = (H[3] * x + H[4] * y + H[5]) / scale - v
    assert.ok(Math.hypot(dx, dy) < 4, `axis ${i}, row ${j}`)
  }
})

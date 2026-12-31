import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseTile } from '../../../support/house-mesh.js'
import { Ray, Vector3 } from 'three'
import { Batch, features } from '../../../src/tiles.js'
import { TILE } from '../../../src/geo.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/2019288.json' with { type: 'json' }

const batch = new Batch()
const select = studiesFor(spec.tile.join(','))
const { building } = loadHouseTile(spec.tile.join('-'))
let matches = 0
for (const f of features(building)) {
  if (f.id !== spec.feature) continue
  for (const ring of f.loadGeometry()) {
    const draw = select(f, [ring], 2019288)
    if (!draw) continue
    assert.equal(select(f, [ring], 0), undefined)
    draw(batch)
    matches++
  }
}
const { position, detail, index } = batch.pack()
const [a, b] = spec.ring
const dx = b[0] - a[0], dz = b[1] - a[1], w = Math.hypot(dx, dz)
const vertices = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
  vertices.push(new Vector3((dx * x + dz * z) / w, position[i + 1] + 0.68, (dz * x - dx * z) / w))
}

function hit(origin, direction) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...direction))
  const p = new Vector3()
  let result, nearest = Infinity
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(vertices[a], vertices[b], vertices[c], false, p)) continue
    const distance = ray.origin.distanceTo(p)
    if (distance >= nearest) continue
    nearest = distance
    result = { d: p.z, y: p.y, kind: detail[a * 3 + 2] }
  }
  return result
}
const top = (x, d) => hit([x, 25, d], [0, -1, 0])
const front = (x, y) => hit([x, y, -6], [0, 0, 1])
function near(value, target) {
  assert.ok(Math.abs(value - target) < 0.004, `${value} vs ${target}`)
}

test('2019288 matches only its exact shell in the shared map feature', () => {
  assert.equal(matches, 1)
  assert.ok(index.length > 0 && index.length < 5000 * 3)
  assert.ok(position.every(Number.isFinite))
})

test('Woodlawn: low roof, two isolated high groups, raised north wall and name panel', () => {
  for (const x of [2, 7, 10, 14, 17]) {
    near(top(x, 5).y, 4.75)
    assert.equal(top(x, 5).kind, 5)
  }
  near(top(7.2, 8).y, 6.11)
  near(top(14, 8).y, 6.22)
  near(top(11, 8).y, 4.75)
  near(top(19, 7).y, 5.213)
  near(top(14, 0.13).y, 5.092)
})

test('four high lights, tripartite entry and separate poster window', () => {
  for (const x of [1.9, 4.4, 6.95, 12]) {
    const pane = front(x, 3.11)
    near(pane.d, 0.188)
    assert.ok(pane.kind > 9.3)
    assert.ok(front(x, 2.48).d < 0.01)
  }
  for (const x of [8.51, 9.36, 10.24]) near(front(x, 2.21).d, 0.19)
  near(front(16.8, 2.23).d, 0.16)
  near(front(17.9, 2.759).d, 0.044)
  near(front(15.91, 2.1).d, 0)
})

test('Woodlawn: three transom lights over a wide sheet and two stacked panes', () => {
  near(front(17.28, 3.2).d, 0.076)
  for (const y of [1.8, 2.03, 2.4]) assert.ok(front(17.28, y).d >= 0.159)
  near(front(18, 2.4).d, 0.076)
  near(front(18.32, 2.03).d, 0.044)
})

test('the inset door has its own head, stiles and projecting pull below the transom', () => {
  near(front(9.35, 2.76).d, 0.094)
  near(front(9.35, 2.67).d, 0.19)
  near(front(9.35, 2.55).d, 0.063)
  near(front(9.04, 2.2).d, 0.063)
  near(front(9.72, 1.55).d, -0.004)
})

test('the stepped landing meets a descending ramp, with ironwork at both depths', () => {
  for (let i = 0; i < 3; i++) near(top(6.72 + i * 0.3, -0.7).y, (i + 1) * 0.1125)
  near(top(9, -1).y, 0.46)
  near(top(14.625, -1).y, 0.237)
  near(top(10.1, -1.651).y, 1.533)
  near(top(14.625, -1.438).y, 1.32)
  assert.equal(top(9, -2.8), undefined)
})

test('the open stair hairpin and ramp curl stand clear of their end posts', () => {
  const railAt = (x, y) => front(x, y).d < -1.3
  assert.ok(railAt(6.9, 1.29) && railAt(6.9, 1.06))
  assert.ok(!railAt(6.9, 1.17) && !railAt(6.9, 0.76))
  assert.ok(railAt(17.75, 1.1) && !railAt(17.67, 1.1))
})

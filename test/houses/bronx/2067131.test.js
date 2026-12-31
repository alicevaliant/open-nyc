import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseTile } from '../../../support/house-mesh.js'
import { Ray, Vector3 } from 'three'
import { Batch, features } from '../../../src/tiles.js'
import { TILE } from '../../../src/geo.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/2067131.json' with { type: 'json' }

const batch = new Batch()
const select = studiesFor(spec.tile.join(','))
const { building } = loadHouseTile(spec.tile.join('-'))
let matches = 0
for (const f of features(building)) {
  if (f.id !== spec.feature) continue
  for (const ring of f.loadGeometry()) {
    const draw = select(f, [ring], 2067131)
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

test('2067131: one traced tile shell, packed within the individual study budget', () => {
  assert.equal(matches, 1)
  assert.ok(index.length > 0 && index.length <= 12000 * 3)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
})

test('Dyre Avenue: two longitudinal ridges, low transverse gable and separate flared spire', () => {
  for (const x of [4.57, 17.18]) {
    near(top(x, 2.7).y, 12.42)
    near(top(x + 2.32, 2.7).y, 9.73)
    near(top(x, 11).y, 12.42)
    assert.equal(top(x + 0.4, 3).kind, 5)
  }
  near(top(8.2, 6.97).y, 11.38)
  near(top(10.88, 6.97).y, 19.34)
  near(top(10.88, 5.57).y, 14.069)
  near(top(10.88, 1.82).y, 9.64)
})

test('Six recessed lights, two attic sashes, raised entrance and stepped approach', () => {
  for (const x of [1.74, 4.33, 6.88, 14.85, 17.27, 19.69]) {
    const pane = front(x + 0.23, 3.56)
    near(pane.d, x < 10 ? 0.094 : -0.076)
    assert.ok(pane.kind > 9.3)
  }
  for (const x of [4.57, 17.18]) assert.ok(front(x + 0.21, 7.75).kind > 9.3)
  near(front(10.43, 2.74).d, 1.643)
  for (let j = 0; j < 7; j++) near(top(10.16, 0.04 - 0.29 * j).y, (7 - j) * 1.31 / 8 + 0.002)
  assert.equal(top(11, -17.2), undefined)
})

test('Four shallow brick recesses flank the two glazed gable openings', () => {
  for (const [x, d] of [[4.57, 0], [17.18, -0.17]]) {
    for (const side of [-1, 1]) {
      const recess = front(x + side * 1.35, 7.85)
      near(recess.d, d + 0.091)
      assert.equal(recess.kind, 0.125)
      near(front(x + side * 0.62, 7.85).d, d)
      near(front(x + side * 1.35, 9.06).d, d)
    }
  }
})

test('Open bow over a straight tie; porch shoulders stand off the glazed entry', () => {
  near(front(10.88, 8.54).d, 1.605)
  near(front(10.88, 8.76).d, 2.042)
  near(front(10.88, 8.97).d, 1.603)
  for (const side of [-1, 1]) {
    const x = 10.9 + side * 1.5
    near(front(x, 4.94).d, 1.29)
    const pane = front(x, 4.34)
    near(pane.d, 1.683)
    assert.ok(pane.kind > 9.3)
  }
})

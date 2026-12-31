import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseTile, packHouse, assertTriangleAreas } from '../../../support/house-mesh.js'
import { Ray, Vector3 } from 'three'
import { features } from '../../../src/tiles.js'
import { TILE } from '../../../src/geo.js'
import { studiesFor } from '../../../src/study.js'
import { draw } from '../../../src/houses/brooklyn/3029501.js'
import spec from '../../../surveys/3029501.json' with { type: 'json' }

const { position, detail, index } = packHouse(draw, spec)
const vertices = []
// From the decoded front seam, metres to street right, up and inward.
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - 8503 * TILE / 4096
  const z = position[i + 2] - 10139 * TILE / 4096
  const n = Math.hypot(15, 4)
  vertices.push(new Vector3((15 * x + 4 * z) / n, position[i + 1] + 0.68, (4 * x - 15 * z) / n))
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
const top = (x, d) => hit([x, 50, d], [0, -1, 0])
const front = (x, y) => hit([x, y, -4], [0, 0, 1])
function near(value, target, eps = 0.003) {
  assert.ok(Math.abs(value - target) < eps, `${value} vs ${target}`)
}

test('3029501: exact ring selects one mesh', () => {
  const tile = loadHouseTile(spec.tile.join('-'))
  const study = studiesFor(spec.tile.join(','))
  let matches = 0
  for (const feature of features(tile.building)) {
    if (feature.id !== spec.feature) continue
    for (const ring of feature.loadGeometry()) {
      if (!study(feature, [ring], spec.bin)) continue
      assert.equal(study(feature, [ring], -1), undefined)
      matches++
    }
  }
  assert.equal(matches, 1)
})

test('3029501: no collapsed packed triangles', () => {
  assert.ok(index.length < 12000 * 3)
  assertTriangleAreas(vertices, index, 1e-9, 'triangle')
})

test('Kol Israel: declining main plane, raised rear and right cover', () => {
  near(top(3, 7).y, 11.299)
  near(top(3, 30).y, 10.593)
  near(top(6, 5).y, 13.6)
  near(top(6, 2.5).y, 12.505)
  near(top(2, 35).y, 12.466)
  near(top(6, 35).y, 11.594)
  near(top(3, -0.37).y, 12.48)
})

test('St Johns Place: five narrow windows and a stepped portal with a deep wheel', () => {
  for (const x of [2.7, 3.53, 4.36, 0.84, 6.19]) {
    const pane = front(x - 0.1, x > 2 && x < 5 ? 8.34 : 4.18)
    near(pane.d, -0.28)
    assert.equal(pane.kind, 9.375)
  }
  near(front(1.73, 3).d, -0.48, 0.02)
  near(front(3.515, 1.4).d, -1.59)
  near(front(3.105, 1.6).d, 0.74)
  const wheel = front(3.68, 5.07)
  near(wheel.d, 0.72)
  assert.equal(wheel.kind, 9.375)
})

test('Kol Israel: three transoms stop the mullions below leaded star lights', () => {
  for (const x of [2.7, 3.53, 4.36]) {
    near(front(x, 8.75).d, -0.33)
    near(front(x + 0.11, 8.91).d, -0.355)
    assert.equal(front(x, 9.1).kind, 9.375)
    near(front(x, 9.32).d, -0.29)
    assert.equal(front(x, 9.32).kind, 9.375)
    assert.equal(front(x, 9.256).kind, 0)
    near(front(x + 0.15, 9.32).d, -0.305)
  }
})

test('Kol Israel: three carved orders, smooth inner surround and relief over the crown', () => {
  for (const side of [-1, 1]) {
    for (const [radius, lift] of [[1.705, 0.014], [1.525, 0.032], [1.345, 0.032], [1.165, 0]]) {
      const x = 3.515 + side * radius
      near(front(x, 2.317).d - front(x, 2.399).d, lift)
    }
  }
  near(front(3.515, 6.21).d - front(3.44, 6.21).d, 0.029)
})

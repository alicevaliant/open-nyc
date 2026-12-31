import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse } from '../../../support/house-mesh.js'
import { Ray, Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/bronx/2005755.js'
import spec from '../../../surveys/2005755.json' with { type: 'json' }

const { position, index, detail } = packHouse(draw, spec)
const points = []
const [[x0, z0], [x1, z1]] = spec.ring
const span = Math.hypot(x1 - x0, z1 - z0)
const u = (x1 - x0) / span, v = (z1 - z0) / span
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - x0 * TILE / 4096
  const z = position[i + 2] - z0 * TILE / 4096
  points.push(new Vector3(u * x + v * z, position[i + 1] + 0.68, u * z - v * x))
}

function probe(origin, dir) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...dir))
  const p = new Vector3()
  let best = Infinity, hit
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, p)) continue
    const d = ray.origin.distanceToSquared(p)
    if (d >= best) continue
    best = d
    hit = { y: p.y, z: p.z, kind: detail[3 * a + 2] }
  }
  return hit
}
const front = (x, y) => probe([x, y, 5], [0, 0, -1])
const above = (x, z, y = 20) => probe([x, y, z], [0, -1, 0])
const near = (v, expected) => assert.ok(Math.abs(v - expected) < 0.003, `${v} vs ${expected}`)

test('Southern Boulevard: seven high lights over seven recessed bays', () => {
  assert.ok(position.every(Number.isFinite) && index.length <= 36000)
  for (let i = 0; i < 7; i++) {
    const x = [3.24, 7.26, 11.28, 15.30, 19.32, 23.34, 27.36][i]
    assert.ok(front(x, 10).kind > 9.125)
    near(front(x + 0.97, 10.15).z, 0)
    near(front(x + 0.14, 5.71).z, -0.6)
    assert.ok(front(x, 6.39).z > 0.04)
    if (i < 6) {
      assert.ok(front(x + 2.01, 2.5).z > 0.06)
      near(front(x + 2.01, 6.81).z, 0.04)
    }
    if (i !== 3) {
      assert.ok(front(x + 0.12, 4.37).kind > 9.125)
      near(front(x + 0.12, 1.89).z, -0.574)
    }
  }
})

test('Hunts Point: double door, stepped threshold and four scan-supported levels', () => {
  for (const x of [14.9, 15.7]) near(front(x, 1.75).z, -0.47)
  for (const [z, h] of [[0.1, 0.45], [0.3, 0.3], [0.6, 0.15]]) near(above(15.3, z, 2).y, h)
  near(above(10, 0).y, 12.76)
  near(above(12, -4).y, 11.6)
  near(above(13, -10).y, 15.14)
  near(above(3, -14).y, 9.74)
  near(above(24, -21).y, 11.28)
  assert.equal(above(19, -14), undefined)
})

test('Upper sash: seven lined reveals, three fine divisions and one lower meeting rail', () => {
  for (let i = 0; i < 7; i++) {
    const x = 3.243 + 4.02 * i
    for (const y of [8.11, 9.96]) {
      const pane = front(x + 0.14, y)
      near(pane.z, -0.24)
      assert.ok(pane.kind > 9.125)
    }
    near(probe([x, 9.2, -0.1], [0, 1, 0]).y, 10.21)
    for (const s of [-1, 1]) {
      // The oblique ray enters the opening and strikes the return before glass.
      near(probe([x + s * 0.465, 9.2, 0.2], [s * 0.5, 0, -1]).z, -0.13)
      assert.ok(front(x + s * 0.97, 9.2).z > 0.1)
    }
    for (const dx of [-0.315, 0, 0.315]) near(front(x + dx, 8.1).z, -0.215)
    near(front(x + 0.14, 8.4).z, i === 0 ? -0.155 : -0.24)
    near(front(x + 0.14, 8.86).z, i === 0 ? -0.24 : -0.155)
  }
})

test('Hunts Point cornice: eighteen brackets on either side of an open centre', () => {
  for (const end of [0, 30.606]) {
    const sign = end ? -1 : 1
    for (let i = 0; i < 18; i++) {
      const x = end + sign * (0.38 + i * 0.63)
      near(front(x, 11.91).z, 0.35)
      near(front(x + sign * 0.31, 11.91).z, 0.18)
    }
  }
  near(front(15.3, 11.91).z, 0.18)
})

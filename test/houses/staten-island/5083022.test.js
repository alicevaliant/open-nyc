import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseTile, assertTriangleAreas } from '../../../support/house-mesh.js'
import { classifyRings } from '@mapbox/vector-tile'
import { Ray, Vector3 } from 'three'
import { Batch, features } from '../../../src/tiles.js'
import { TILE } from '../../../src/geo.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/5083022.json' with { type: 'json' }

const [tx, ty] = spec.tile
const tile = loadHouseTile(`${tx}-${ty}`)
const part = [...features(tile.building)].find((f) => f.id === spec.feature)
const study = studiesFor(spec.tile.join(','))
const parts = classifyRings(part.loadGeometry()).filter((rings) => study(part, rings, 5083022))
assert.equal(parts.length, 1)
const [rings] = parts
const batch = new Batch()
study(part, rings, 5083022)(batch)
const { position, index, detail } = batch.pack()
const points = []
const [[a, b], , , , , [c, d]] = spec.ring
const w = Math.hypot(c - a, d - b), u = (c - a) / w, v = (d - b) / w
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - (a * TILE) / 4096, z = position[i + 2] - (b * TILE) / 4096
  points.push(new Vector3(u * x + v * z, position[i + 1] + 0.68, u * z - v * x))
}

test('5083022 requires both its city ID and its exact mapped outline', () => {
  assert.equal(study(part, rings, 0), undefined)
  const changed = structuredClone(rings)
  changed[0][1].x++
  assert.equal(study(part, changed, spec.bin), undefined)
})

test('5083022 stays bounded with no triangles collapsed by float packing', () => {
  assert.ok(index.length < 8000 * 3)
  for (const { x, y, z } of points) assert.ok(x > -0.11 && x < 17.85 && y > -0.54 && y < 9.24 && z > -9.56 && z < 9.73)
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})

function hit(x, y, z, vertical = false) {
  return cast(new Ray(new Vector3(x, y, z), vertical ? new Vector3(0, -1, 0) : new Vector3(0, 0, -1)))
}

function cast(ray) {
  const p = new Vector3()
  let best
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, p)) continue
    const distance = ray.origin.distanceTo(p)
    if (!best || best.distance > distance) best = { y: p.y, z: p.z, kind: detail[3 * a + 2], distance }
  }
  return best
}
const top = (x, z) => hit(x, 20, z, true)?.y
function near(value, expected, epsilon = 0.006) {
  assert.ok(Math.abs(value - expected) < epsilon, `${value} vs ${expected}`)
}

test('three distinct ridges, three stacks and the low continuous rear roof', () => {
  near(top(2.6, -2.19), 7.01)
  near(top(7.2, -2.19), 8.05)
  near(top(15.8, -2.19), 6.36)
  near(top(8.84, -0.83), 7.05, 0.014)
  near(top(10, -7.23), 4.675)
  near(top(0.6, -1.9), 8.14)
  near(top(12.45, -1.95), 9.23)
  near(top(17.17, -2.1), 7.46)
})

test('Amboy porch posts stand clear of the entry and divided sashes', () => {
  for (const x of [5.08, 7.59, 10.12, 12.6]) near(hit(x, 3.2, 4).z, 2.213)
  near(hit(6.14, 3.35, 3).z, -0.22)
  for (const x of [1.21, 9.04, 11.34, 14.35]) {
    const pane = hit(x, 3.21, 3)
    near(pane.z, -0.11)
    assert.equal(pane.kind, 9.375)
  }
  for (const x of [6.6, 8.87, 11.19]) assert.equal(hit(x, 5.57, 3).kind, 9.25)
  near(top(6.14, 2.18), 4.525)
})

test('the photographed sightline under the porch clears all four transom lights', () => {
  const eye = new Vector3(...spec.sources[0].camera.slice(0, 3))
  const sight = (x, z) => cast(new Ray(eye, new Vector3(x, 4.22, z).sub(eye).normalize()))
  for (const x of [5.39, 5.96, 6.32, 6.89]) {
    const light = sight(x, -0.18)
    near(light.z, -0.18)
    assert.equal(light.kind, 9.375)
  }
  near(sight(6.14, -0.125).z, -0.125)
  for (const x of [5.39, 6.89]) {
    near(hit(x, 2.76, 1).z, -0.10)
    near(hit(x, 2.89, 1).z, -0.18)
    for (const y of [3.16, 3.52]) near(hit(x, y, 1).z, -0.145)
  }
})

test('the clear sashes have projecting stiles, a deep meeting rail and finer muntins', () => {
  for (const [x, y, width, height] of [
    [1.21, 3.36, 0.7, 1.26], [9.04, 3.39, 0.82, 1.34], [11.34, 3.4, 0.82, 1.34], [14.35, 3.05, 0.58, 1.06],
  ]) {
    near(hit(x, y, 1).z, -0.032)
    for (const s of [-1, 1]) {
      near(hit(x + s * (width / 2 + 0.02), y, 1).z, -0.055)
      near(hit(x + s * width / 6, y + 0.12, 1).z, -0.083)
      near(hit(x, y + s * height / 4, 1).z, -0.078)
    }
  }
  for (const x of [6.6, 8.87, 11.19]) {
    for (const offset of [-0.13, 0.13]) near(hit(x + offset, 5.57, 1).z, -0.045)
  }
})

test('the raised lawn ends before the pavement, with a lower stair cut at the right', () => {
  near(top(12.2, 9.42), 0.96)
  near(top(15.8, 9.42), 0.16)
  near(top(15.8, 8.85), 0.48)
  assert.equal(top(15.8, 9.82), undefined)
})

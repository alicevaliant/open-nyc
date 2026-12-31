import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseFeature, assertTriangleAreas, depthHit, outwardPoints, meshProbe } from '../../../support/house-mesh.js'
import { Ray, Vector3 } from 'three'
import { Batch } from '../../../src/tiles.js'
import { TILE } from '../../../src/geo.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/3057491.json' with { type: 'json' }

const feature = loadHouseFeature(spec)
const select = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry()
const matching = rings.filter((r) => select(feature, [r], spec.bin))

test('Hanson Place Seventh-day Adventist Church: only the exact mapped polygon and BIN are registered', () => {
  assert.equal(spec.bin, 3057491)
  assert.equal(matching.length, 1)
  assert.equal(select(feature, matching, spec.bin + 1), undefined)
  const changed = matching[0].map(({ x, y }) => ({ x, y }))
  changed[1].x++
  assert.equal(select(feature, [changed], spec.bin), undefined)
})

const batch = new Batch()
select(feature, matching, spec.bin)(batch)
const { index, position, detail } = batch.pack()
const [a, b] = spec.ring, dx = b[0] - a[0], dz = b[1] - a[1], span = Math.hypot(dx, dz)
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
  points.push(new Vector3((dx * x + dz * z) / span, position[i + 1] + 0.68, (dz * x - dx * z) / span))
}

function hit(x, y, d, down = false) {
  return depthHit(points, index, detail, [x, y, d], down ? [0, -1, 0] : [0, 0, 1])
}

function near(value, expected, epsilon = 0.006) {
  assert.ok(Math.abs(value - expected) < epsilon, `${value} vs ${expected}`)
}
const top = (x, d) => hit(x, 50, d, true)?.y

test('Hanson Place: two gables, a shallower nave and a hipped back', () => {
  assert.ok(index.length / 3 <= 12000)
  assertTriangleAreas(points, index, 1e-9, 'triangle')
  near(top(6.3, 1), 14.273, 0.025)
  near(top(6.3, 12), 14.12, 0.03)
  near(top(13, 12), 12.15, 0.04)
  near(top(15.75, 35.7), 14.25)
  near(top(5, 37), 14.241, 0.02)
  near(top(5, 44), 11.97, 0.06)
  near(top(6.32, 24), 15.43)
  assert.equal(top(17.71, 22), undefined)
})

test('Hanson Place: open porch, four columns and divided upper openings', () => {
  for (const x of [1.06, 4.64, 8.14, 11.56]) near(hit(x, 5, -2).d, 0.05, 0.024)
  for (const x of [2.85, 6.33, 9.83]) {
    near(hit(x, 3.14, -2).d, 1.767)
    near(hit(x, 7.38, -2).kind, 9.375)
  }
  for (let i = 0; i < 8; i++) near(top(6.3, -0.5 - i * 0.239), 1.37 - 0.17 * i)
  assert.equal(top(6.3, -2.42), undefined)
  for (const x of [-2.66, 15.2]) near(hit(x, 5.31, -1).kind, 9.375)
})

test('Hanson Place: the wing arches retain a brick margin inside the continuous pale rim', () => {
  for (const i of [2, 3, 14]) {
    const wall = outwardPoints(position, spec.ring.slice(i))
    const ray = meshProbe(wall, index, detail)
    const at = (offset, y) => ray([2.753 + offset, y, 1], [0, 0, -1])
    for (const side of [-1, 1]) {
      near(at(side * 0.56, 4.8).kind, 9.375)
      near(at(side * 0.56, 4.8).z, -0.24)
      near(at(side * 0.73, 5).z, 0)
      near(at(side * 1.1, 5).z, 0.11)
    }
    for (const h of [4.05, 4.98, 6.75, 7.4]) near(at(0, h).z, -0.21)
    near(at(0, 5.93).z, -0.17)
    near(at(0, 8.25).kind, 9.375)
    near(at(0, 8.5).z, 0)
    near(at(0, 8.85).z, 0.11)
  }
})

test('Hanson Place: recessed upper lights and heavier heads in the open portico', () => {
  for (const x of [2.85, 6.33, 9.83]) {
    near(hit(x, 7.52, -2).d, 2)
    near(hit(x + 0.78, 7.52, -2).d, 1.66)
    near(hit(x, 8.28, -2).d, 1.64)
    near(hit(x, 6.93, -2).d, 1.59)
  }
})

test('Hanson Place: blocks project from both pediment slopes above the smaller door hoods', () => {
  for (const side of [-1, 1]) {
    near(hit(6.3 + side * 2, 12.73, -2).d, -0.32)
    near(hit(6.3 + side * 1.78, 12.85, -2).d, -0.08)
  }
  for (const [x, y] of [[2.85, 4.6], [6.33, 5.35], [9.83, 4.6]]) near(hit(x, y, -2).d, 1.59)
})

test('South Portland: distinct five-light groups on the nave and projecting transept', () => {
  for (const [start, axes] of [[7.528, [2, 6.49, 10.41, 14.79, 19.22]], [28.454, [1.49, 4.28, 7.12, 9.97, 12.74]]]) {
    for (const axis of axes) {
      const ray = new Ray(new Vector3(21, 5.27, start + axis + 0.19), new Vector3(-1, 0, 0))
      const p = new Vector3()
      let right = 0, kind
      for (let i = 0; i < index.length; i += 3) {
        const a = index[i], b = index[i + 1], c = index[i + 2]
        if (ray.intersectTriangle(points[a], points[b], points[c], false, p) && p.x > right) {
          right = p.x
          kind = detail[3 * a + 2]
        }
      }
      near(kind, 9.375)
      near(right, start < 10 ? 16.91 : 17.88, 0.15)
    }
  }
})

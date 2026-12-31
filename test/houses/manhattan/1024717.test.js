import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseTile, inwardPoints, assertTriangleAreas, depthHit } from '../../../support/house-mesh.js'
import { Batch, features } from '../../../src/tiles.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/1024717.json' with { type: 'json' }

const batch = new Batch()
const tile = loadHouseTile('4824-6157')
const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
const match = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1024717))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 1024717 + 1), undefined)
match(feature, rings, 1024717)(batch)
const { position, index, detail } = batch.pack()
const points = inwardPoints(position, spec.ring)
function hit(x, y, d, dx = 0, dy = 0, dd = 1) {
  return depthHit(points, index, detail, [x, y, d], [dx, dy, dd])
}
function near(value, expected) {
  assert.ok(Math.abs(value - expected) < 0.006, `${value} vs ${expected}`)
}
const top = (x, d) => hit(x, 70, d, 0, -1, 0)?.y

test('1024717: packed survey has finite, nondegenerate triangles', () => {
  assert.ok(index.length < 12000 * 3)
  assertTriangleAreas(points, index, 1e-9, 'triangle')
  const faces = new Set()
  for (let i = 0; i < index.length; i += 3) {
    const key = [index[i], index[i + 1], index[i + 2]].map(j => points[j].toArray().join(',')).sort().join('|')
    assert.ok(!faces.has(key), `duplicate triangle ${i / 3}`)
    faces.add(key)
  }
})

test('252 West 45th: sloping field and distinct higher rear volumes', () => {
  for (const d of [6, 10, 17]) near(top(8, d), 14.793 + d * 0.024)
  near(top(12, 10), 18.27)
  near(top(5, 23), 30.67)
  near(top(5, 26), 27.25)
  near(top(10, 22), 21.24)
  near(top(10, 25), 23.88)
  near(top(10, 32), 16.31)
})

test('252 West 45th: gold doors, bronze canopy and three glazed lights beneath blind arches', () => {
  const front = (x, y) => hit(x, y, -5)
  for (let i = 0; i < 4; i++) {
    const x = 7.5 + (i + 0.5) * 1.65
    assert.equal(front(x, 2.61).kind, 9.25)
    for (const side of [-1, 1]) assert.equal(front(x + 0.4 * side, 1.8).kind, 9.375)
  }
  near(top(8, -3), 4.06)
  assert.equal(top(8, -3.7), undefined)
  for (const x of [7.32, 9.79, 12.26]) {
    assert.equal(front(x + 0.09, 5.92).kind, 9.25)
    near(front(x, 8.46).d, -0.037)
    near(front(x, 10.97).d, -0.24)
    near(front(x, 11.17).d, -0.295)
  }
  for (const x of [2.93, 16.52]) near(front(x + 0.55, 12.31).d, -0.132)
  for (let i = 0; i < 6; i++) near(front(5.949 + 1.54 * i, 16.88).d, -0.16)
  near(front(6.75, 16.88).d, 0.571)
})

test('252 West 45th: stepped arch returns and recessed, barred lights', () => {
  for (const x of [7.32, 9.79, 12.26]) {
    // Slice down through the outside of the moulding, then up through the soffit.
    near(hit(x + 0.04, 11.5, -0.16, 0, -1, 0).y, 11.178)
    near(hit(x + 0.04, 10.63, -0.16, 0, 1, 0).y, 10.823)
    near(hit(x + 0.09, 5.92, -1).d, -0.055)
    near(hit(x + 0.22, 5.92, -1).d, -0.099)
    near(hit(x + 0.51, 5.92, -1).d, -0.336)
    near(hit(x + 0.09, 5.92, -0.24, 0, 1, 0).y, 6.47)
    for (const side of [-1, 1]) near(hit(x, 5.92, -0.24, side, 0, 0).distance, 0.418)
  }
})

test('252 West 45th: beveled courses, paired door rails and two rows of sheltered lamps', () => {
  for (const x of [0.29, 18.65]) {
    near(hit(x, 0.67, -1).d, -0.172)
    near(hit(x, 0.522, -1).d, -0.144)
    near(hit(x, 0.86, -1).d, -0.116)
  }
  for (let i = 0; i < 4; i++) for (const side of [-1, 1]) {
    const x = 8.325 + 1.65 * i + 0.404 * side
    near(hit(x, 2.09, -1).d, -0.113)
    near(hit(x, 1.98, -1).d, -0.058)
  }
  for (const d of [-1.02, -2.91]) {
    const up = x => hit(x, 2, d, 0, 1, 0)
    assert.equal(up(4.92).kind, 9)
    near(up(4.92).y, 3.37)
    near(up(5.04).y, 3.382)
    near(up(5.22).y, 3.395)
  }
})

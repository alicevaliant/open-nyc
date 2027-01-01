import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseFeature, inwardPoints, meshProbe } from '../../../support/house-mesh.js'
import { Batch } from '../../../src/tiles.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/1076192.json' with { type: 'json' }

const batch = new Batch()
const feature = loadHouseFeature(spec)
const fit = studiesFor(spec.tile.join(','))
const matches = feature.loadGeometry().filter((r) => fit(feature, [r], spec.bin))
assert.equal(matches.length, 1)
fit(feature, matches, spec.bin)(batch)
const { position, index, detail } = batch.pack()
const points = inwardPoints(position, spec.ring)
test('47th Street: stepped shoulders, slots and high central parapet', () => {
  assert.ok(index.length / 3 < 12000)
  const near = (y, d) => points.some(p => Math.abs(p.y - y) < .01 && Math.abs(p.z - d) < .01)
  assert.ok(near(42.75, 0))
  assert.ok(near(51.4, 3))
  assert.ok(near(62.3, 4.8))
  assert.ok(near(74.14, 8))
  const corners = kind => points.filter((p, i) => detail[3 * i + 2] === kind &&
    Math.abs(p.y - 66.076) < .01 && Math.abs(p.z - 7.94) < .01)
  const slots = corners(9.375)
  assert.equal(slots.length, 12) // two lower corners per pane, three pairs
  const sills = corners(0)
  assert.equal(sills.length, 12)
  for (const p of slots) assert.ok(sills.some(q => p.distanceTo(q) < .001))
  const edges = slots.map(p => 140 + 3 * p.x - 3.7 * p.z).sort((a, b) => a - b)
  for (const [i, pixel] of [195, 200, 208, 213, 221, 226].entries()) {
    assert.ok(Math.abs((edges[2 * i] + edges[2 * i + 1]) / 2 - pixel) < 2)
  }
})

const hit = meshProbe(points, index, detail)

test('47th Street: glass sits behind the spandrel and the pale ribs', () => {
  const front = (x, y) => hit([x, y, -1], [0, 0, 1])
  const glass = front(1.52, 8.6)
  const band = front(1.52, 9.8)
  const jamb = front(2.24, 8.6)
  assert.equal(glass.kind, 9.375)
  assert.equal(band.kind, 0)
  assert.ok(glass.z - band.z > .09 && band.z - jamb.z > .07)
  const head = hit([1.52, 9, -.12], [0, 1, 0])
  assert.ok(Math.abs(head.y - 9.64) < .01)
})

test('east return: four interrupted ranks with a broad blank between groups', () => {
  const side = (depth, y) => hit([-1, y, depth], [1, 0, 0]).kind
  for (const d of [20, 15, 7.7, 5.6]) {
    assert.equal(side(d, 47), 9.375)
    assert.equal(side(d, 48.6), 0)
  }
  assert.equal(side(11, 47), 0)
  assert.equal(side(15, 41), 0)
})

test('terraces: shoulder and crown slots have lined heads and jambs behind the bands', () => {
  for (const [x, y, d, head] of [[10.5, 52.2, 4.8, 53.595], [27.79, 66.4, 8, 67.726]]) {
    const pane = hit([x, y, d - 1], [0, 0, 1])
    const band = hit([x, y + 1.7, d - 1], [0, 0, 1])
    assert.equal(pane.kind, 9.375)
    assert.equal(band.kind, 0)
    assert.ok(Math.abs(pane.z - (d - .06)) < .002 && Math.abs(pane.z - band.z - .1) < .002)
    const inside = [x, y, d - .11]
    assert.ok(Math.abs(hit(inside, [0, 1, 0]).y - head) < .002)
    for (const s of [-1, 1]) assert.ok(Math.abs(hit(inside, [s, 0, 0]).x - x - s * .53) < .002)
  }
})

test('47th Street: sparse lit panes project near bright patches in the 1933 exposure', () => {
  // Centroids of selected connected groups above 238 in the 374 × 505 crop.
  const marks = [
    [164.5, 306.5], [175, 384.1], [173.8, 288.1], [178.3, 287.7], [140.4, 261.3],
    [149.5, 227.7], [166.5, 226.5], [177.5, 224.5], [270, 275.7], [243.5, 295],
    [252, 278], [254.7, 229.3], [222.6, 202.8], [231, 200.5], [241.2, 197.6],
  ]
  const corners = points.filter((_, i) => detail[3 * i + 2] === 9.25)
  assert.equal(corners.length, marks.length * 4)
  for (let i = 0; i < corners.length; i += 4) {
    const { x, y, z } = corners[i].clone().lerp(corners[i + 2], .5)
    const u = 140 + 3 * x - 3.7 * z, v = 304 - 5.45 * (y - 42.75) - .34 * x - .55 * z
    const j = marks.findIndex(([a, b]) => Math.hypot(a - u, b - v) < 6)
    assert.ok(j >= 0, `unmatched light at ${u}, ${v}`)
    marks.splice(j, 1)
  }
})

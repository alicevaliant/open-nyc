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
  const slots = points.filter(p => Math.abs(p.y - 66.076) < .01 && Math.abs(p.z - 7.94) < .01)
  assert.equal(slots.length, 12) // two lower corners per pane, three pairs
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

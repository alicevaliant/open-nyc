import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseTile, rotatedPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { Batch, features } from '../../../src/tiles.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/1024788.json' with { type: 'json' }

const key = spec.tile.join(',')
const tile = loadHouseTile(spec.tile.join('-'))
const match = studiesFor(key)
const hits = []
for (const feature of features(tile.building)) {
  if (feature.id !== spec.feature && feature.id !== 524889980) continue
  for (const ring of feature.loadGeometry()) {
    const draw = match(feature, [ring], spec.bin)
    if (!draw) continue
    assert.equal(feature.id, spec.feature)
    assert.equal(match(feature, [ring], 0), undefined)
    hits.push(draw)
  }
}
assert.equal(hits.length, 1)
const mesh = new Batch()
hits[0](mesh)
const { position, index, detail } = mesh.pack()
const points = rotatedPoints(position, spec.ring)

const probe = meshProbe(points, index, detail)
const front = (x, y) => probe([x, y, 6], [0, 0, -1])
const top = (x, d) => probe([x, 40, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('1024788: one matched ground part with bounded non-degenerate mesh', () => {
  assert.ok(index.length < 36000 && detail.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-9, 'triangle')
  const faces = new Set()
  for (let i = 0; i < index.length; i += 3) {
    const key = [index[i], index[i + 1], index[i + 2]].map(k => points[k].toArray().join(',')).sort().join(';')
    assert.ok(!faces.has(key), `duplicate triangle ${i / 3}`)
    faces.add(key)
  }
})

test('St Malachy: asymmetric nave with two low decks, recessed entrance and rose', () => {
  near(top(4, 12).y, 11.62)
  near(top(10, 12).y, 10.36)
  near(top(15.51, 12).y, 19.135)
  for (const x of [13.51, 17.51]) near(top(x, 12).y, 16.459)
  near(front(14.87, 1.52).z, -0.13)
  near(front(15.63, 0.1).z, 1.32)
  for (const x of [14.23, 14.93, 15.63, 16.33, 17.03]) assert.ok(front(x, 10).kind > 9.125)
  for (const [x, y] of [[15.63, 13.94], [14.81, 12.55], [16.45, 12.55]]) near(front(x, y).z, 0.15)
})

test('St Malachy: the aisle deck does not mask the two recessed banks of lights', () => {
  // Local eye on W 49th. The old shell hid the lower lights even from here.
  const eye = [19.4, 1.6, 17.67]
  for (const x of [9.255, 10.025, 10.795, 20.56, 21.33, 22.1]) {
    near(front(x, 9.1).z, -1.76)
    const hit = probe(eye, [x - eye[0], 9.6 - eye[1], -1.76 - eye[2]])
    near(hit.z, -1.76)
    assert.ok(hit.kind > 9.125)
  }
  for (const x of [8.1, 11.6, 19.6, 23]) {
    near(front(x, 10).z, -1.8)
    for (const d of [0.5, 1.5]) near(top(x, d).y, 8.63)
  }
})

test('St Malachy: both gablet rakes return behind the face, with the upper ornaments seated on them', () => {
  for (const side of [-1, 1]) {
    const inside = probe([15.63, 7.04, 0.25], [side, 0, 0])
    near(inside.x, 15.63 + side * 1.153)
    near(front(15.63 + side * 0.25, 9.05).z, 0.54)
    near(front(15.63 + side * 2.03, 0.4).z, -0.55)
  }
})

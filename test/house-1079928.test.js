import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1079928.json' with { type: 'json' }

const file = new URL('../public/harbor/14-4824-6159.gz', import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const pick = studiesFor('4824,6159')
const rings = feature.loadGeometry().filter(r => pick(feature, [r], spec.bin))
assert.equal(rings.length, 1)
assert.equal(pick(feature, rings, 1079929), undefined)
const batch = new Batch()
pick(feature, rings, spec.bin)(batch)
const { position, detail, index } = batch.pack()
const pts = []
for (let i = 0; i < position.length; i += 3) {
  const dx = position[i] - 782 * TILE / 4096, dz = position[i + 2] + 2016 * TILE / 4096
  pts.push(new Vector3((8 * dx - 11 * dz) / Math.sqrt(185), position[i + 1] + 0.68,
    (11 * dx + 8 * dz) / Math.sqrt(185)))
}
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.001, `${a} != ${b}`)

test('499 Broadway: bounded ironwork, recessed lights and low rear roof', () => {
  assert.ok(index.length < 36000)
  near(Math.max(...pts.map(p => p.z)), 1.2)
  const triangles = []
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(pts[index[i]], pts[index[i+1]], pts[index[i+2]])
    assert.ok(tri.getArea() > 1e-9)
    triangles.push(tri)
  }
  for (const [depth, height] of [[1.8, 17.16], [17.5, 16.4], [31.2, 16.847], [33, 5.15]]) {
    const ray = new Ray(new Vector3(2, 24, -depth), new Vector3(0, -1, 0))
    const hits = triangles.map(t => ray.intersectTriangle(t.a, t.b, t.c, false, new Vector3()))
    near(Math.max(...hits.filter(Boolean).map(p => p.y)), height)
  }
})

test('499 Broadway: project the nine packed glass heads into the 2011 view', () => {
  const glass = pts.filter((p, i) => detail[i * 3 + 2] === 9.375 && p.y > 5)
  const { marksPx } = spec.sources[0]
  let mark = 0
  for (const [sill] of spec.fit.rows) for (const axis of spec.fit.axes) {
    const pane = glass.filter(p => Math.abs(p.x - axis) < 0.7 && p.y > sill - 0.01 && p.y < sill + 3)
    const x = (Math.min(...pane.map(p => p.x)) + Math.max(...pane.map(p => p.x))) / 2
    const y = Math.max(...pane.map(p => p.y))
    near(pane[0].z, -0.2)
    // Wall homography from the four survey corners, ignoring glazing recess.
    const w = 1 - 0.0184614 * x + 0.00810639 * y
    const u = (540 + 6.87685 * x + 4.44283 * y) / w
    const v = (1001 - 17.75995 * x - 21.04506 * y) / w
    const [a, b] = marksPx[mark++]
    assert.ok(Math.hypot(u - a, v - b) < 5)
  }
})

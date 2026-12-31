import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseFixture, packMatchedRing, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/5086916.json' with { type: 'json' }

const { match, feature } = loadHouseFixture(spec, studiesFor)
const { position, index, detail } = packMatchedRing(match, feature, 5086916)
const [a] = spec.ring
const angle = Math.atan2(5, -1)
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
  points.push(new Vector3(x, position[i + 1] + 2, z).applyAxisAngle(new Vector3(0, 1, 0), angle))
}

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 40, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.003, `${a} vs ${b}`)

test('5086916 production match has a bounded, nondegenerate mesh', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-9)
})

test('Kreischer: pitched and stepped roofs, open lookout, portico and south lights', () => {
  near(top(-1.82, 4.4).y, 9.4)
  near(top(6, 12.18).y, 12.08)
  near(top(6, 14.54).y, 9.866)
  near(top(0.98, 6.23).y, 13.92)
  near(top(3.75, 14.8).y, 14.2)
  near(top(5.34, 5.47).y, 4.715)
  near(top(9.41, 14.8).y, 4.539)
  near(top(2.94, -0.745).y, 0.324)
  // The open yard is on the tile ground, not the elevated drive.
  near(top(2.94, -1.066).y, 0.162)
  assert.equal(front(2.32, 6.92).kind, 9.375)
  for (const d of [9.03, 9.91, 10.79, 12.83, 15.33]) {
    assert.equal(probe([14, 6.89, -d], [-1, 0, 0]).kind, 9.375)
  }
  const apex = points.reduce((a, p) => p.y > a.y ? p : a)
  near(apex.y, 15.94)
  assert.ok((front(apex.x + 0.46, 9.55)?.z ?? -99) < apex.z)
})

test('Kreischer: three diamond panels per south porch bay and a clear stair between descending rails', () => {
  const south = (d, y) => probe([14, y, -d], [-1, 0, 0]).x
  const start = 1.243, end = 8.166, pitch = (end - start) / 9
  for (let i = 0; i < 9; i++) {
    const d = start + (i + 0.5) * pitch
    near(south(d, 1.17), 6.213) // filled center, not crossed sticks
    assert.ok(south(d - 0.245, 1.08) < 5) // see through the open corner
    near(south(d, 1.65), 6.273) // raised cap
  }
  near(south(start + 3 * pitch, 0.35), 6.383)
  near(south(start + 4 * pitch, 0.35), 6.108)
  near(probe([1.4, 1.24, 0.62], [1, 0, 0]).x, 1.981)
  near(top(2.04, -1.07).y, 1.14)
  near(top(3.04, -1.07).y, 0.162)
  near(top(4.08, -1.07).y, 1.14)
})

test('Kreischer: gable, rake brackets, spire and photographed window groups project onto the source', () => {
  const [angle, distance, f, eye, a, b, c] = spec.fit.projection
  const axis = new Vector3(a, b, c)
  const turn = axis.length()
  axis.normalize()
  for (const [x, d, y, targetU, targetV] of spec.fit.controls) {
    const p = points.find(p => Math.hypot(p.x - x, p.y - y, p.z + d) < 0.003)
    assert.ok(p, `missing (${x},${d},${y})`)
    const v = new Vector3(p.x * Math.cos(angle) - p.z * Math.sin(angle), eye - p.y,
      distance - p.x * Math.sin(angle) - p.z * Math.cos(angle)).applyAxisAngle(axis, turn)
    const u = 480 + f * v.x / v.z, h = 360 + f * v.y / v.z
    assert.ok(Math.hypot(u - targetU, h - targetV) < 12, `${u},${h} versus ${targetU},${targetV}`)
  }
})

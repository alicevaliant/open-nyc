import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../../../src/tiles.js'
import { TILE } from '../../../src/geo.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/5107516.json' with { type: 'json' }

const tile = gunzipSync(readFileSync(new URL('../../../public/harbor/14-4819-6167.gz', import.meta.url)))
const feature = [...features(decode(tile).building)].find(f => f.id === spec.feature)
const lookup = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry().filter(r => lookup(feature, [r], spec.bin))
assert.equal(rings.length, 1)
const mesh = new Batch()
lookup(feature, rings, spec.bin)(mesh)
const { position, detail, index } = mesh.pack()
const points = []
// Undo the rotation into city space. The third coordinate here is depth inland.
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - (-17906 * TILE) / 4096, z = position[i + 2] - (29584 * TILE) / 4096
  const u = -0.6178215519, v = 0.7863183388
  points.push(new Vector3(u*x+v*z, position[i + 1] + 0.68, v*x-u*z))
}

test('Billiou-Stillwell-Perine House: packed drawing is finite and requires the correct polygon and BIN', () => {
  assert.equal(feature.properties.render_height, 8)
  assert.equal(lookup(feature, rings, 0), undefined)
  assert.equal(lookup(feature, [[...rings[0]].reverse()], spec.bin), undefined)
  assert.ok(index.length > 0 && index.length < 11500 * 3)
  for (let i = 0; i < index.length; i += 3) {
    const t = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(Number.isFinite(t.getArea()) && t.getArea() > 1e-9)
  }
})

function hit(x, y, d, dx, dy, dd) {
  const ray = new Ray(new Vector3(x, y, d), new Vector3(dx, dy, dd)),
    p = new Vector3()
  let nearest = Infinity,
    found
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i],
      b = index[i + 1],
      c = index[i + 2]
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, p)) continue
    const distance = p.distanceTo(ray.origin)
    if (distance >= nearest) continue
    nearest = distance
    found = { x: p.x, y: p.y, d: p.z, kind: detail[3 * a + 2], distance }
  }
  return found
}
function near(value, expected, margin = 0.004) {
  assert.ok(Math.abs(value - expected) < margin, `${value} vs ${expected}`)
}
const top = (x, d) => hit(x, 16, d, 0, -1, 0)

test('four distinct ridges, longer backslope, matched dormers and high brick stack', () => {
  for (const [x, d, y] of [
    [3, 2.28, 5.48], [11, 3.32, 6.13], [10, 9.8, 2.4], [15, 6.15, 3.73],
    [19, 9.46, 8.09], [24, 9.77, 5.37], [8.94, 1, 5.95], [13.44, 1, 5.95],
  ]) {
    const p = top(x, d)
    near(p.y, y, .025)
    assert.equal(p.kind, 5)
  }
  near(top(21.5, 9.5).y, 8.84)
  assert.equal(top(20, 3), undefined)
  assert.equal(top(3, 8), undefined)
  assert.equal(top(8, 11), undefined)
})

test('the recessed sashes and shelter follow the two separate wall lines', () => {
  for (const [x, y, d] of [
    [10.03, 1.62, 0], [11.59, 1.62, 0], [13.1, 1.62, 0], [14.68, 1.62, 0],
    [8.94, 4.6, .61], [13.44, 4.6, .61], [18.48, 1.14, 6.4],
    [23.98, 1.09, 6.58], [25.98, 1.09, 6.58],
  ]) {
    const p = hit(x, y, -3, 0, 0, 1)
    near(p.d, d + .107)
    assert.equal(p.kind, 9.375)
  }
  near(hit(8.07, 1.5, -3, 0, 0, 1).d, .18)
  near(top(7.26, -1.1).y, 3.135, .01)
})

test('both exposed end gables carry their own openings', () => {
  for (const [x, y, d] of [
    [16.12, 3.98, 2.12], [16.12, 3.98, 4.6], [16.12, 1.35, 1.53], [16.12, 1.35, 5.1],
    [27.58, 3.6, 8.93], [27.58, 3.6, 10.51],
  ]) {
    const p = hit(x + 1, y, d, -1, 0, 0)
    near(p.x, x - .107)
    assert.equal(p.kind, 9.375)
  }
  near(hit(29, 1.32, 9.84, -1, 0, 0).x, 27.416)
})

test('low wing: three shutters, lapped boards turning the corner and continuing into the gable', () => {
  const front = (x, y) => 6.58 - hit(x, y, 5, 0, 0, 1).d
  const end = (d, y) => hit(29, y, d, -1, 0, 0).x - 27.58
  for (const x of [23.4, 25.4, 26.55]) assert.ok(front(x, 1.12) > .08)
  // The fourth jamb faces an uninterrupted stretch of boards. Above each
  // break a board stands proud; its face recedes toward the next lap.
  for (const at of [y => front(24.55, y), y => end(7.2, y)]) {
    for (const lap of [1.182, 1.408, 1.634]) {
      near(at(lap+.02), .032)
      near(at(lap-.02), .008)
    }
  }
  near(end(9.7, 4.592), .032)
  near(end(9.7, 4.552), .008)
  assert.ok(front(27.41, 1.78) > .13)
})

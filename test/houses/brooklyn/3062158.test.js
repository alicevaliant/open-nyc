import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse } from '../../../support/house-mesh.js'
import { Ray, Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/brooklyn/3062158.js'
import spec from '../../../surveys/3062158.json' with { type: 'json' }

const { position, index, detail } = packHouse(draw, spec)
const vertices = []
for (let i = 0; i < position.length; i += 3)
  vertices.push(new Vector3(position[i], position[i + 1] + 0.68, position[i + 2]))

function probe(edge, x, h, depth = -4, down = false) {
  const [a, b] = spec.ring.slice(edge, edge + 2)
  const u = new Vector3(b[0] - a[0], 0, b[1] - a[1]).normalize()
  const v = new Vector3(u.z, 0, -u.x)
  const start = new Vector3(a[0] * TILE / 4096, h, a[1] * TILE / 4096)
  start.addScaledVector(u, x).addScaledVector(v, depth)
  const ray = new Ray(start, down ? new Vector3(0, -1, 0) : v)
  const p = new Vector3()
  let hit, nearest = Infinity
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(vertices[a], vertices[b], vertices[c], false, p)) continue
    const d = p.distanceTo(start)
    if (d >= nearest) continue
    nearest = d
    hit = { h: p.y, depth: depth + d, kind: detail[a * 3 + 2] }
  }
  return hit
}
const top = (x, d) => probe(0, x, 25, d, true)?.h
function near(value, expected, tolerance = 0.004) {
  assert.ok(Math.abs(value - expected) < tolerance, `${value} vs ${expected}`)
}

test('66 North 6th: three gridded panels above the paired barred openings', () => {
  const glass = vertices.filter((p, i) => p.y > 6.55 && detail[3 * i + 2] === 9.375)
  assert.equal(glass.length, 3 * 15 * 12 * 4)
  for (const x of [1.095, 6.239, 11.482]) {
    const hit = probe(0, x, 7.295)
    near(hit.depth, 0.134)
    assert.equal(hit.kind, 9.375)
  }
  near(probe(0, 5.5, 7.26).depth, 0)
  for (const x of [11.53, 14.271]) {
    near(probe(0, x, 4.04).depth, 0.043)
    near(probe(0, x + 0.062, 4.04).depth, 0.195)
  }
})

test('66 North 6th: two recessed grids above the bow, divided by a deep central bar', () => {
  for (const left of [2.99, 6.233]) {
    for (let i = 0; i < 16; i++) {
      const hit = probe(0, left + (i + 0.5) * 0.195, 5.06)
      near(hit.depth, 0.18)
      assert.equal(hit.kind, 9.375)
      if (i) near(probe(0, left + i * 0.195, 5.06).depth, 0.192)
    }
  }
  for (const x of [2.9, 6.17, 9.45]) near(probe(0, x, 5.06).depth, 0.035)
  near(probe(0, 6.17, 5.4).depth, 0)
  // Inside the lip, the low row continues behind the bow to the jambs.
  near(probe(0, 6.33, 3.4, -1).depth, 0.18)
  near(probe(0, 3.2, 3.4, -0.25).depth, -0.063)
})

test('66 North 6th: fine guard rails ahead of the lower sashes', () => {
  for (const [x, y] of [[11.59, 3.733], [14.34, 3.701]]) {
    for (const rise of [0.464, 1.391]) {
      near(probe(0, x, y + rise).depth, 0.062)
      near(probe(0, x, y + rise + 0.06).depth, 0.195)
    }
  }
})

test('66 North 6th: shutter and bow project by different amounts; no low overhang', () => {
  near(probe(0, 6.19, 3.83).depth, -2.679)
  assert.ok(probe(0, 3.47, 3.83).depth > -1.5)
  near(top(6.19, -2.45), 4.171)
  assert.ok(probe(0, 6, 2.03).depth > -0.115)
  const [a, b] = spec.ring
  const u = new Vector3(b[0] - a[0], 0, b[1] - a[1]).normalize()
  const origin = new Vector3(a[0] * TILE / 4096, 0, a[1] * TILE / 4096)
  for (const pt of vertices) {
    const out = (pt.z - origin.z) * u.x - (pt.x - origin.x) * u.z
    if (out > 0.3) assert.ok(pt.y > 3.3 && out < 2.8)
  }
})

test('66 North 6th: two pitches, distinct front and rear equipment outlines', () => {
  near(top(7.2, 6), 9.84, 0.02)
  near(top(7.2, 16), 9.61, 0.02)
  near(top(7.2, 24), 9.77, 0.02)
  near(top(2, 2), 12.1)
  near(top(2, 8), 13.42)
  near(top(2, 14), 9.56, 0.02)
  near(top(13, 26), 11.56)
  assert.equal(top(13, 29.8), undefined)
  assert.ok(index.length / 3 < 4500)
})

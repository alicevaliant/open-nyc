import { test } from 'node:test'
import assert from 'node:assert/strict'
import { rowFront } from '../src/row-front.js'
import profile from '../src/studies/sylvan-front.json' with { type: 'json' }

test('both hands keep the grilles below the parlor windows and three glazed bays above', () => {
  for (const [number, w] of [
    [1, 5.67],
    [2, 8.31],
  ]) {
    const h = 9.8,
      panes = []
    let triangles = 0
    function check([x, y, z]) {
      assert.ok(x >= 0 && x <= w && y >= 0 && y <= h && z > 0 && z < 0.6)
    }
    function face(points, color, kind) {
      points.forEach(check)
      triangles += points.length - 2
      if (kind === 9.25 || kind === 9.375) {
        const center = (i) => points.reduce((s, p) => s + p[i], 0) / points.length
        panes.push([center(0) / w, center(1) / h])
      }
    }
    function box(l, y, z, r, top, depth) {
      check([l, y, z])
      check([r, top, depth])
      assert.ok(l < r && y < top && z < depth)
      triangles += 12
    }
    const mirror = (xs) => xs.map((x) => 1 - x).reverse()
    const p =
      number === 1
        ? profile
        : { ...profile, windows: mirror(profile.windows), upper: mirror(profile.upper) }
    rowFront({ w, h, number, face, box }, p)
    assert.ok(triangles <= 1250)
    assert.equal(panes.length, 12)
    function count(x, bottom, top) {
      return panes.filter(([u, y]) => Math.abs(x - u) < 1e-6 && y > bottom && y < top).length
    }
    for (const x of p.windows) {
      assert.equal(count(x, 0, p.base), 1)
      assert.equal(count(x, p.sill, p.head), 2)
    }
    for (const x of p.upper) assert.equal(count(x, p.topSill, p.topHead), 2)
  }
})

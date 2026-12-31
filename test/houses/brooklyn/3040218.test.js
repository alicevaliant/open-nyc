import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse } from '../../../support/house-mesh.js'
import { Ray, Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/brooklyn/3040218.js'
import spec from '../../../surveys/3040218.json' with { type: 'json' }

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

const banks = [[0, [2.48, 6.41, 9.52]], [4, [2.61, 5.97, 9.18]], [5, [2.76, 6.76, 10.82]]]

test('Saratoga: three paired lights on each wing and the Macon return', () => {
  for (const [i, centers] of banks) {
    for (const x of centers) {
      for (const dx of [-0.37, 0.37]) {
        const hit = probe(i, x + dx, 3.09)
        near(hit.depth, 0.208)
        assert.ok([9.25, 9.375].includes(hit.kind))
      }
      near(probe(i, x, 3.09).depth, 0.096)
      near(probe(i, x + 1.19, 3.09).depth, 0)
      assert.ok(probe(i, x, 5.52).depth < -0.15)
    }
  }
})

test('Saratoga: a single transom spans both stepped sashes below each projecting tablet', () => {
  for (const [i, centers] of banks) {
    for (const x of centers) {
      const transom = probe(i, x, 4.86)
      assert.ok([9.25, 9.375].includes(transom.kind))
      near(probe(i, x, 3.82).depth, 0.096)
      // Between the lintel and course, the key widens over the brick.
      near(probe(i, x + 0.34, 5.31).depth, 0)
      assert.ok(probe(i, x + 0.34, 5.55).depth < -0.1)
      for (const dx of [-0.37, 0.37]) {
        const side = probe(i, x + dx, 4.86)
        assert.equal(side.kind, transom.kind)
        near(side.depth, transom.depth)
        const upper = probe(i, x + dx, 3.82)
        assert.equal(upper.kind, transom.kind)
        assert.ok(upper.depth < probe(i, x + dx, 3.09).depth - 0.04)
        for (const h of [3.5, 4.55]) {
          const rail = probe(i, x + dx, h)
          assert.equal(rail.kind, 0)
          assert.ok(rail.depth < 0.1)
        }
        assert.ok(probe(i, x + dx, 6.01).depth < -0.12)
      }
    }
  }
})

test('Saratoga: entrance is set behind the stone, with a raised landing and sloping approach', () => {
  near(probe(2, 2.62, 1.8).depth, 0.312)
  near(probe(2, 3.48, 1.8).depth, 0.312)
  assert.ok(probe(2, 1.55, 2.2).depth < 0)
  near(probe(2, 3, 25, -0.89, true).h, 0.682)
  assert.ok(top(19, -2.32) > top(25, -2.32) + 0.32)
  assert.equal(top(15, -5.1), undefined)
})

test('Saratoga: long pitched roof, west cross hip and lower northwest annex', () => {
  near(top(10, 6.12), 9.27, 0.02)
  near(top(10, 2.8), 7.82, 0.03)
  // Laser fit uses the corner-to-corner axis: depth here is 9.96 m.
  near(top(10, 9.8), 12.123 - 0.445 * 9.96, 0.1)
  assert.ok(top(16.44, 11.16) > 8.56)
  near(top(25.2, 14), 5.49)
  assert.equal(top(7.9, 14.3), undefined)
  assert.ok(index.length / 3 < 5000)
})

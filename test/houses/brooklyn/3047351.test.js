import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse } from '../../../support/house-mesh.js'
import { Ray, Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/brooklyn/3047351.js'
import spec from '../../../surveys/3047351.json' with { type: 'json' }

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
const top = (x, d) => probe(0, x, 45, d, true)?.h
function near(value, expected, tolerance = 0.004) {
  assert.ok(Math.abs(value - expected) < tolerance, `${value} vs ${expected}`)
}

test('Decatur: four narrow arched lights flanking the broad rose window', () => {
  for (const x of [1.96, 4.48, 13.9, 16.42]) {
    near(probe(0, x + 0.22, 8.05).depth, 0.22)
    near(probe(0, x, 8.05).depth, 0.084)
    near(probe(0, x + 0.55, 10.14).depth, 0)
  }
  for (const x of [7.77, 8.609, 9.472, 10.33]) {
    assert.equal(probe(0, x, 8.13).kind, 9.375)
  }
  near(probe(0, 9.19, 10.89).depth, 0.182)
  assert.ok(probe(0, 9.19, 11.97).depth < -0.16)
})

test('Decatur: four fanlights under paired arches, stepped jambs and aligned rails', () => {
  for (const x of [8.338, 10.042]) {
    near(probe(0, x, 10.52).depth, 0.116) // common timber arch above each blue roundel
    near(probe(0, x, 10.2).depth, 0.182)
    for (const u of [x - 0.426, x + 0.426]) {
      near(probe(0, u, 9.9).depth, 0.128)
      near(probe(0, u, 9.74).depth, 0.192)
      near(probe(0, u, 8.28).depth, 0.135)
    }
  }
  for (const side of [-1, 1]) {
    near(probe(0, 9.19 + side * 1.8, 8).depth, -0.125)
    near(probe(0, 9.19 + side * 2.04, 8).depth, -0.167)
  }
})

test('Decatur: two raised portals, recessed transoms and three lower lights', () => {
  for (const x of [1.96, 16.42]) {
    near(probe(0, x, 2, -0.4, true).h, 1.239)
    assert.ok(top(x, -1.1) > top(x, -2.5))
    near(probe(0, x + 0.4, 3.85).depth, 0.201)
    near(probe(0, x, 5.27).depth, -0.386)
  }
  for (const x of [4.71, 9.83, 14.13]) near(probe(0, x, 3.25).depth, 0.22)
  near(probe(0, 4.95, 5.13).depth, 0)
})

test('Decatur: vent caps, west annex, west stack, roof valley and lantern', () => {
  for (const x of [6.09, 12.29]) near(top(x, 0.56), 15.929)
  near(top(-1.7, 3), 8.94)
  near(top(0.2, 7.71), 15.946)
  near(top(7.5, 6), 12.83)
  near(top(7.48, 14.3), 18.84)
  near(top(7.5, 25), 11.53)
  assert.ok(index.length / 3 < 12000 && position.every(Number.isFinite))
})

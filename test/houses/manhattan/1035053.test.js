import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse } from '../../../support/house-mesh.js'
import { Ray, Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/manhattan/1035053.js'
import spec from '../../../surveys/1035053.json' with { type: 'json' }

const { position, detail, index, tint } = packHouse(draw, spec)
const vertices = [], span = Math.hypot(32, 59)
for (let i = 0; i < position.length; i += 3) {
  const dx = position[i] - 5502 * TILE / 4096, dz = position[i + 2] + 11985 * TILE / 4096
  vertices.push(new Vector3((32 * dx - 59 * dz) / span, position[i + 1] + 0.68, (59 * dx + 32 * dz) / span))
}
function hit(x, y, z, direction) {
  const ray = new Ray(new Vector3(x, y, z), direction), p = new Vector3()
  let best = Infinity, surface
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i]
    if (!ray.intersectTriangle(vertices[a], vertices[index[i + 1]], vertices[index[i + 2]], false, p)) continue
    const d = ray.origin.distanceTo(p)
    if (d < best) {
      best = d
      surface = { y: p.y, z: p.z, kind: detail[3 * a + 2], red: tint[3 * a] }
    }
  }
  return surface
}
const front = (x, y) => hit(x, y, 2, new Vector3(0, 0, -1))
const top = (x, z) => hit(x, 45, z, new Vector3(0, -1, 0))
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 0.002, `${actual} vs ${expected}`)

test('730 Fifth: base stops at terrace, with lower rear wing and open notch', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 36000 && vertices.every(p => p.y <= 38.25))
  near(top(16, -4).y, 38.05)
  near(top(27, -30).y, 38.05)
  near(top(-16, -51).y, 31.1)
  near(top(-16, -63).y, 26.7)
  assert.equal(top(-17, -22), undefined)
})

test('730 Fifth: four panels in each of six strips; lattice alternates on the left', () => {
  for (const x of [7.67, 10.21, 12.74, 15.29, 17.85, 20.4]) {
    for (const y of [17.35, 21.16, 25, 28.66]) {
      near(front(x, y).z, 0.16)
      assert.equal(front(x, y).red, 255)
    }
    for (const y of [11.5, 15, 19, 23, 26.5, 30, 34]) assert.equal(front(x, y).kind, 9.375)
  }
  near(front(22.9, 21.16).z, 0)
  for (const [x, y] of [[2.69, 23], [5.18, 26.5]]) assert.equal(front(x, y).kind, 0)
  for (const [x, y] of [[5.18, 23], [2.69, 26.5]]) assert.equal(front(x, y).kind, 9.375)
})

test('730 Fifth: niche heads and tall bays above the original storefront plane', () => {
  for (const x of [2.26, 3.7, 5.14]) near(front(x, 7.85).z, 0.24)
  for (const x of [8.9, 13.98, 19.13, 24.25]) near(front(x, 8.96).z, 0.15)
  for (const x of [4.746, 13.015, 20.707]) {
    near(front(x, 2.5).z, 0)
    assert.equal(top(x, 0.6)?.y > 30, true)
    assert.equal(top(x, 1), undefined)
  }
})

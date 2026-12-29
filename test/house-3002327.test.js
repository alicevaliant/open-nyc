import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-3002327.js'
import spec from '../surveys/3002327.json' with { type: 'json' }

const m = new Batch()
draw(m, spec)
const { position, index, detail } = m.pack()
// North wall of the actual 13 m part. +z is depth *into* the building.
const span = Math.hypot(15, 3)
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - 1222 * TILE / 4096
  const z = position[i + 2] - 5038 * TILE / 4096
  points.push(new Vector3((-15 * x - 3 * z) / span, position[i + 1] + 0.68, (15 * z - 3 * x) / span))
}

function probe(origin, dir) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...dir))
  const p = new Vector3()
  let hit, distance = Infinity
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, p)) continue
    if (p.distanceTo(ray.origin) >= distance) continue
    distance = p.distanceTo(ray.origin)
    hit = { y: p.y, d: p.z, kind: detail[3 * a + 2] }
  }
  return hit
}
const front = (x, y) => probe([x, y, -4], [0, 0, 1])
const top = (x, d) => probe([x, 17, d], [0, -1, 0])
const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 0.003, `${actual} != ${expected}`)

test('58 Joralemon: raised roof falls off both sides and ends; surrounding deck slopes back', () => {
  for (const [x, d, h] of [
    [3, 1.5, 12.299],
    [1.3, 8, 12.159],
    [6, 8, 12.159],
    [3, 13, 12.051],
    [3.75, 8, 15.412],
    [2.75, 8, 15.10],
    [4.65, 8, 15.10],
    [3.75, 4.475, 15.10],
    [3.75, 11.835, 15.10],
  ]) {
    const hit = top(x, d)
    assert.equal(hit.kind, 5)
    close(hit.y, h)
  }
  assert.equal(top(0.5, 13), undefined)
  close(top(3, -0.37).y, 12.56)
})

test('2 + 3 + 3 dark twelve-lights: separate recessed upper and lower sash, real muntins', () => {
  for (const [y, h, centers] of [
    [2.52, 4.48, [3.46, 5.69]],
    [5.88, 7.69, [1.17, 3.46, 5.69]],
    [9.03, 10.67, [1.17, 3.46, 5.69]],
  ]) {
    for (const x of centers) {
      for (const offset of [-0.31, 0, 0.31]) {
        for (const i of [1, 3, 5, 7]) {
          const hit = front(x + offset, y + (h - y) * i / 8)
          assert.equal(hit.kind, 9.375)
          close(hit.d, i < 4 ? 0.18 : 0.14)
        }
      }
      close(front(x, (y + h) / 2).d, 0.085)
      close(front(x, y - 0.06).d, -0.125)
      assert.equal(front(x + 0.157, y + 0.24).kind, 0)
    }
  }
  assert.ok(Math.abs(front(2.51, 6.03).d) < 0.01)
  assert.ok(detail.every((k, i) => i % 3 !== 2 || k <= 5 || k === 9.375))
})

test('left stoop climbs to paneled double leaves; sloping hatch behind an open fence', () => {
  for (let i = 0; i < 9; i++) {
    const hit = probe([1.15, 2.3, -2.31 + 0.24 * i], [0, -1, 0])
    close(hit.y, 0.195 * (i + 1))
  }
  for (const x of [0.82, 1.52]) close(front(x, 2.55).d, 0.305)
  close(front(0.57, 2.55).d, 0.28)
  close(front(0.23, 3.55).d, -0.19)
  close(front(2.32, 0.85).d, -2.278)
  assert.ok(front(2.41, 0.85).d < front(2.41, 1.12).d - 0.4)
  assert.equal(top(3, -2.5), undefined)
})

test('bounded packed triangles inside tapered party lines with only low work beyond the cornice', () => {
  assert.ok(index.length / 3 < 7500)
  for (const { x, y, z } of points) {
    const d = Math.max(0, z)
    assert.ok(x >= 0.06329 * d - 0.001 && x < 6.924 + 0.03186 * d)
    assert.ok(y >= -0.601 && y < 15.414 && z >= -2.426 && z < 14.025)
    if (z < -0.426) assert.ok(y < 2.55)
  }
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9)
  }
})

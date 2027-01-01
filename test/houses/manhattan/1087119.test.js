import test from 'node:test'
import assert from 'node:assert/strict'
import { assertTriangleAreas, packHouse } from '../../../support/house-mesh.js'
import { Ray, Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/manhattan/1087119.js'
import spec from '../../../surveys/1087119.json' with { type: 'json' }

const { position, index, detail, tint } = packHouse(draw, spec)
const [[a, b], [c, d]] = spec.ring
const span = Math.hypot(c - a, d - b), unit = TILE / 4096
const u = (c - a) / span, v = (d - b) / span
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a * unit, z = position[i + 2] - b * unit
  points.push(new Vector3(u * x + v * z, position[i + 1] + 0.68, u * z - v * x))
}

function probe(origin, direction) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...direction)), p = new Vector3()
  let limit = Infinity, hit
  for (let i = 0; i < index.length; i += 3) {
    const j = index[i]
    if (!ray.intersectTriangle(points[j], points[index[i + 1]], points[index[i + 2]], false, p)) continue
    const distance = ray.origin.distanceToSquared(p)
    if (distance >= limit) continue
    limit = distance
    hit = { y: p.y, z: p.z, kind: detail[j * 3 + 2], warm: tint[j * 3] > tint[j * 3 + 2] }
  }
  return hit
}
const front = (x, y) => probe([x, y, 2], [0, 0, -1])
const roof = (x, depth) => probe([x, 210, -depth], [0, -1, 0])

test('Sixth Avenue: ribs, fine divisions and seven warm bays above the taller ribbons', () => {
  const bay = span * unit / 8
  for (let i = 0; i < 8; i++) {
    const x = (i + 0.5) * bay
    assert.equal(front(x, 102.8).warm, i > 0)
    assert.equal(front(x, 82.3).kind, 9.375)
    assert.equal(front(x, 80).kind, 0)
    assert.equal(front(x, 165.8).kind, 9.375)
    assert.ok(front((i + 0.2) * bay, 82.3).z > 0.06)
    assert.ok(front(i * bay + 0.06, 82.3).z > 0.23)
  }
})

test('Park face: only the first stack crosses the band above the warm row', () => {
  const bay = span * unit / 8
  for (let i = 0; i < 8; i++) {
    assert.equal(front((i + 0.5) * bay, 107).kind, i === 0 ? 9.375 : 0)
  }
  const split = 0.4 * bay + 0.18
  for (const center of [71.1, 82.3, 87.6, 93, 173.1, 176.6]) {
    assert.ok(front(split, center).z > 0.12)
    assert.equal(front(split + bay, center).kind, 9.375)
  }
  assert.equal(front(split, 76.9).kind, 9.375)
})

test('Recessed ribbons: a tall light below four shorter ones, and a second dark pair aloft', () => {
  const x = span * unit * 2.5 / 8
  for (const center of [82.3, 87.6, 93, 98]) {
    assert.ok(front(x, center).z < -0.1)
    assert.ok(front(x, center - 1.3).z > 0.1)
    assert.equal(front(x, center + 1.45).kind, 0)
  }
  assert.equal(front(x, 76.9 + 1.45).kind, 9.375)
  for (const center of [147, 150.8, 162.2, 165.8, 169.6]) {
    assert.equal(front(x, center + 1.24).kind, 9.375)
  }
  assert.equal(front(x, 154.4 + 1.24).kind, 0)
})

test('The roof spans the east strip and shoulders but not the separate center or low corners', () => {
  for (const [x, depth] of [[30, 6], [4, 23], [57, 23]]) {
    assert.ok(Math.abs(roof(x, depth).y - 184.59) < 0.002)
  }
  for (const x of [4, 30, 57]) assert.equal(roof(x, 38), undefined)
  assert.equal(roof(30, 25), undefined)
  assert.ok(index.length < 12000 * 3 && position.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-9)
})

test('Pale light groups: low dark heads reverse above, and the taller ribbon has a bright central triplet', () => {
  const pane = span * unit / 40
  const at = (i, y) => front((i + 0.5) * pane, y)
  const depth = (i, y, z) => {
    const p = at(i, y)
    assert.equal(p.kind, 9.375)
    assert.ok(Math.abs(p.z - z) < 0.002, `pane ${i} at ${y}: ${p.z}`)
  }
  for (const y of [38.1, 43.6, 49.1]) {
    depth(22, y - 0.6, -0.2)
    depth(22, y + 1.1, -0.12)
    depth(20, y - 0.6, -0.12)
  }
  depth(17, 55.5, -0.2)
  depth(17, 54, -0.12)
  for (let i = 5; i < 10; i++) depth(i, 76.9, i > 5 && i < 9 ? -0.2 : -0.12)
  depth(3, 102.8, -0.2)
  depth(1, 102.8, -0.12)
  assert.ok(front(8 * pane, 102.8).z > 0.1)
  assert.ok(front(8 * pane, 165.8).z < 0.07)
  depth(7, 139.2, -0.08)
  depth(7, 143.1, 0)
  depth(8, 143.1, -0.08)
})

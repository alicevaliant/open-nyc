import test from 'node:test'
import assert from 'node:assert/strict'
import { meshProbe, outwardPoints, packHouse } from '../../../support/house-mesh.js'
import { studiesFor } from '../../../src/study.js'
import { Ray, Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { Batch } from '../../../src/tiles.js'
import { draw } from '../../../src/houses/bronx/2014129.js'
import spec from '../../../surveys/2014129.json' with { type: 'json' }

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
const front = (x, y) => probe([x, y, 7], [0, 0, -1])
const roof = (x, depth) => probe([x, 25, -depth], [0, -1, 0])

test('St. James: separate projecting doors and the rose between gable lancets', () => {
  for (const x of [2.72, 7.2]) assert.equal(front(x, 2.85).kind, 9.375)
  for (const x of [10.67, 15.45]) assert.equal(front(x, 2.72).kind, 9.375)
  assert.equal(front(13.1, 6.94).kind, 9.375)
  assert.ok(front(13.28, 1.76).warm && front(13.28, 1.76).z > 2.7)
  assert.ok(front(-1.49, 1.76).warm && front(-1.49, 1.76).z > 3.18)
})

test('St. James: paired aisle cusps below a small glazed eye in a raised stone arch', () => {
  for (const x of [2.53, 7.01]) {
    for (const side of [-1, 1]) assert.equal(front(x + side * 0.305, 3.86).kind, 9.375)
    assert.equal(front(x, 3.86).kind, 0)
    const eye = front(x, 4.35), rim = front(x + 0.21, 4.35)
    assert.equal(eye.kind, 9.375)
    assert.ok(rim.kind === 0 && rim.z > eye.z + 0.03)
    assert.equal(front(x, 4.62).kind, 0)
    assert.ok(front(x, 4.92).z > eye.z + 0.1)
  }
})

test('St. James: gable door rails stand above paired panels and the rose has a deep rim', () => {
  const hit = meshProbe(outwardPoints(position, spec.ring.slice(2)), index, detail)
  // Start between the iron balustrade and the door.
  const depth = (x, y) => hit([x, y, 0.6], [0, 0, -1]).z
  for (const x of [4.1, 4.66]) {
    const rail = depth(x, 1.24)
    assert.ok(rail > depth(x, 0.7) + 0.045 && rail > depth(x, 1.85) + 0.045)
  }
  assert.ok(depth(4.28, 8.42) > depth(4.28, 6.94) + 0.15)
})

test('St. James: broken aisle pitch under the nave and a lower transverse ridge', () => {
  assert.ok(Math.abs(roof(3, 1).y - 6.15) < 0.15)
  assert.ok(Math.abs(roof(3, 7.77).y - 15.35) < 0.22)
  assert.ok(Math.abs(roof(12.94, -1).y - 12.85) < 0.18)
  assert.ok(index.length < 12000 * 3 && position.every(Number.isFinite))
})

test('St. James: only the southern duplicate is empty in Illustrated', () => {
  const exact = studiesFor('4828,6151')
  const feature = { id: 2760618820, extent: 4096, properties: { render_height: 18, render_min_height: 0 } }
  const clipped = [[19496, -36928], ...spec.ring.slice(0, 9).reverse(), ...spec.ring.slice(-4).reverse(),
    [19427, -36928], [19496, -36928]]
  const points = clipped.map(([x, z]) => ({ x: x - 16384, y: z + 36864 }))
  const b = new Batch()
  exact(feature, [points], spec.bin)(b)
  assert.equal(b.indices.length, 0)
  assert.equal(exact(feature, [points], 2014130), undefined)
  points[1].x++
  assert.equal(exact(feature, [points], spec.bin), undefined)
})

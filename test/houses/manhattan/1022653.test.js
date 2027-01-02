import test from 'node:test'
import assert from 'node:assert/strict'
import { assertTriangleAreas, loadHouseFeature, meshProbe, outwardPoints, packHouse } from '../../../support/house-mesh.js'
import { draw } from '../../../src/houses/manhattan/1022653.js'
import spec from '../../../surveys/1022653.json' with { type: 'json' }

const { position, index, detail } = packHouse(draw, spec)
const points = outwardPoints(position, spec.ring)
const ray = meshProbe(points, index, detail)
const side = meshProbe(outwardPoints(position, [spec.ring[3], spec.ring[0]]), index, detail)
const face = (x, y) => ray([x, y, 2], [0, 0, -1])
const along = (x, y) => side([x, y, 2], [0, 0, -1])
const down = (x, d) => ray([x, 40, -d], [0, -1, 0])
const near = (v, expected) => assert.ok(Math.abs(v - expected) < 0.002, `${v} versus ${expected}`)

test('1550 Broadway uses one short corner of a grouped 16 m map feature', () => {
  const feature = loadHouseFeature(spec)
  assert.equal(feature.properties.render_height, 16)
  const parts = feature.loadGeometry().filter(r => r.length === 5 && r[0].x === 3581 && r[0].y === 1388)
  assert.equal(parts.length, 1)
  assert.ok([2, 1, 0, 3].every((k, i) => {
    const p = parts[0][k]
    return p.x === spec.ring[i][0] && p.y - 12288 === spec.ring[i][1]
  }))
  assert.ok(index.length / 3 < 12000 && position.every(Number.isFinite) && detail.every(Number.isFinite))
  assertTriangleAreas(points, index, 0.00001, '1550 Broadway')
})

test('the display glass encloses two recessed entries with an intermediate pier and light wells', () => {
  for (const x of [1, 2.68, 6.15, 7.03]) near(face(x, 1.23).z, 0)
  for (const x of [3.4, 4.86]) near(face(x, 1.23).z, -1.02)
  near(face(4.12, 1.23).z, -0.24)
  near(ray([3.4, 1.63, -0.5], [0, 1, 0]).y, 3.7)
  for (const x of [3.10, 5.11]) assert.equal(ray([x, 1.63, -0.26], [0, 1, 0]).kind, 9)
  for (const p of points) if (p.y < 2.5) assert.ok(p.z < 0.13 && p.x > -0.15)
})

test('both upper casings leave clear faces, then give way to windows and the plain rear wing', () => {
  for (const y of [6.29, 10, 15.73]) {
    for (const x of [0.15, 3.8, 7.53]) near(ray([x, y, 0.28], [0, 0, -1]).z, 0.26)
    for (const x of [23.76, 28, 31.46]) near(side([x, y, 0.28], [0, 0, -1]).z, 0.26)
  }
  for (const x of [17.5, 21.6]) assert.equal(along(x, 8.96).kind, 9.375)
  near(along(13, 8.96).z, -0.58)
})

test('raked front deck, rooftop box and open rack remain separate from the lower rear deck', () => {
  for (const d of [1.9, 5, 14]) near(down(3.17, d).y, 15.6 - 0.06 * d)
  near(down(3.17, 11.4).y, 20.06)
  for (const d of [16.7, 29]) near(down(3.17, d).y, 11.83)
  for (const x of [1.16, 3.86, 6.56]) near(face(x, 26).z, 0.21 * x - 8.3)
  assert.equal(face(2.6, 26), undefined)
  // No final diagonal may run past the top rail into empty space.
  near(Math.max(...points.map(p => p.y)), 31.12)
  assert.equal(down(3, 32), undefined)
})

import assert from 'node:assert/strict'
import { packHouse } from '../../../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/staten-island/5000820.js'
import { footprintIndex, tileMatcher } from '../../../src/records.js'
import { decode, features } from '../../../src/tiles.js'
import spec from '../../../surveys/5000820.json' with { type: 'json' }

test('the 344 Westervelt part, not the other building on the lot, matches the city outline', () => {
  const read = (path) => gunzipSync(readFileSync(new URL('../../../public/' + path, import.meta.url)))
  const tile = decode(read('harbor/14-4820-6164.gz'))
  const f = [...features(tile.building)].find((f) => f.id === spec.feature)
  const matches = f.loadGeometry().filter(
    (r) =>
      r.length === spec.ring.length + 1 &&
      spec.ring.every(([x, y], j) => {
        const p = r[(3 - j + spec.ring.length) % spec.ring.length]
        return p.x - 4 * 4096 === x && p.y + 4 * 4096 === y
      }),
  )
  assert.equal(matches.length, 1)
  assert.equal(f.properties.render_height, 14)
  const { cells } = footprintIndex(
    JSON.parse(read('records/nyc.gz')).filter(([, bbl]) => bbl === 5000380035),
  )
  assert.equal(tileMatcher(cells, ...spec.tile)(f, matches).bin, spec.bin)
})

const { position, index, detail } = packHouse(draw, spec)
const points = []
for (let j = 0; j < position.length; j += 3) {
  const dx = position[j] + (14632 * TILE) / 4096,
    dz = position[j + 2] - (18273 * TILE) / 4096,
    n = Math.hypot(35, 6)
  points.push(new Vector3((35 * dx - 6 * dz) / n, position[j + 1] + 0.68, (-6 * dx - 35 * dz) / n))
}
function hit(x, y, d, dx, dy, dd) {
  const ray = new Ray(new Vector3(x, y, d), new Vector3(dx, dy, dd))
  let result
  const p = new Vector3()
  for (let j = 0; j < index.length; j += 3) {
    const a = index[j],
      b = index[j + 1],
      c = index[j + 2]
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, p)) continue
    const distance = p.distanceTo(ray.origin)
    if (!result || result.distance > distance)
      result = { distance, x: p.x, y: p.y, d: p.z, kind: detail[3 * a + 2] }
  }
  return result
}
const top = (x, d) => hit(x, 20, d, 0, -1, 0)
const east = (y, d) => hit(18, y, d, -1, 0, 0)
const north = (x, y) => hit(x, y, 17, 0, 0, -1)
function near(actual, want, tolerance = 0.005) {
  assert.ok(Math.abs(actual - want) < tolerance, `${actual} vs ${want}`)
}

test('three stacks, flat crown, steep hip and much lower wraparound roof', () => {
  for (const [x, d, y] of [
    [12.2, 11, 15.27],
    [13.05, 6.4, 15.42],
    [-0.15, 5.6, 15.25],
    [5, 7, 14.25],
    [8, 13.94, 12.775],
    [8, 14.72, 11.38],
    [14.67, 9.1, 6.62],
    [9.8, 0.4, 6.72],
  ]) {
    near(top(x, d).y, y, y < 7 ? 0.22 : 0.05)
  }
  // Beyond the step in the porch there is only lawn, not a roof.
  near(top(15.65, 10).y, 0, 0.015)
  assert.equal(top(15.65, 10).kind, -1)
  assert.equal(top(15.65, 7).kind, 5)
  assert.ok(top(1.88, 13.55).y < 7)
})

test('paired front dormers flank the stack; sash and north return sit behind masonry', () => {
  for (const d of [9.16, 12.89]) {
    const p = east(12.31, d)
    near(p.x, 12.425)
    assert.equal(p.kind, 9.375)
    assert.ok(top(12.5, d).y > 13.3)
  }
  for (const d of [9.42, 13.13]) {
    for (const h of [4.22, 8.2]) {
      const p = east(h, h === 8.2 && d < 10 ? 8.81 : d)
      near(p.x, 12.205)
      assert.equal(p.kind, 9.375)
    }
  }
  near(north(10.32, 8.2).d, 14.255)
  near(north(10.2, 1.39).d, 14.433)
  near(east(8.2, 10.7).x, 12.35, 0.012)
})

test('the veranda stands on piers and turns into a rail-free end above bare props', () => {
  near(east(1.65, 5.44).x, 15.96, 0.015)
  near(east(1.65, 10.68).x, 15.19, 0.015)
  near(east(1.65, 11.34).x, 12.35, 0.012)
  near(east(3.56, 11.34).x, 15.038)
  near(north(14.39, 1.2).d, 14.375)
  near(north(12.58, 1.2).d, 14.375)
  assert.ok(north(13.69, 3.55).d < 8.4)
  near(hit(13.69, 3.53, 13.5, 0, -1, 0).y, 2.87)
  // Open space between two fretwork boards, a scallop and the upper rail.
  near(north(13.695, 6.115).d, 14.344)
  assert.ok(north(13.597, 6.115).d < 14)
  near(north(13.597, 6.375).d, 14.429)
})

test('drawing is bounded, finite and retains all small pieces after packing', () => {
  assert.ok(index.length < 14500 * 3)
  near(top(21, 7).y, -0.06, 0.018)
  for (const p of points)
    assert.ok(
      p.x >= -0.67 && (p.x < 16.18 || (p.x <= 26.01 && p.y < 0.01)) && p.y >= -0.43 && p.y < 15.5 && p.z >= -0.26 && p.z < 15.13,
    )
  for (let j = 0; j < index.length; j += 3) {
    const tri = new Triangle(points[index[j]], points[index[j + 1]], points[index[j + 2]])
    assert.ok(tri.getArea() > 1e-8)
  }
})

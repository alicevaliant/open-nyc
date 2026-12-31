import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseTile, assertTriangleAreas } from '../../../support/house-mesh.js'
import { Ray, Vector3 } from 'three'
import { Batch, features } from '../../../src/tiles.js'
import { TILE } from '../../../src/geo.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/3026500.json' with { type: 'json' }

function match(tile, id) {
  const map = loadHouseTile(tile.join('-'))
  const select = studiesFor(tile.join(','))
  const draws = []
  for (const f of features(map.building)) {
    if (f.id !== id) continue
    for (const ring of f.loadGeometry()) {
      const draw = select(f, [ring], spec.bin)
      if (!draw) continue
      assert.equal(select(f, [ring], -1), undefined)
      assert.equal(select(f, [ring.slice(1)], spec.bin), undefined)
      draws.push(draw)
    }
  }
  assert.equal(draws.length, 1)
  const batch = new Batch()
  draws[0](batch)
  return batch.pack()
}

const { position, detail, index } = match(spec.tile, spec.feature)
const [[x0, z0], [x1, z1]] = spec.ring
const span = Math.hypot(x1 - x0, z1 - z0)
const u = (x1 - x0) / span, v = (z1 - z0) / span
const vertices = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - x0 * TILE / 4096, z = position[i + 2] - z0 * TILE / 4096
  vertices.push(new Vector3(x*u + z*v, position[i+1] + 0.68, x*v - z*u))
}

test('3026500: exact tile dispatch emits a finite nondegenerate mesh within budget', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length > 0 && index.length <= 36000)
  assertTriangleAreas(vertices, index, 1e-9, 'triangle')
})

function hit(origin, direction) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...direction))
  let nearest = Infinity, result
  const p = new Vector3()
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i+1], c = index[i+2]
    if (!ray.intersectTriangle(vertices[a], vertices[b], vertices[c], false, p)) continue
    const distance = ray.origin.distanceTo(p)
    if (distance < nearest) {
      nearest = distance
      result = { height: p.y, depth: p.z, material: detail[3*a+2] }
    }
  }
  return result
}
const top = (x, d) => hit([x, 50, d], [0, -1, 0]).height
const front = (x, y) => hit([x, y, -18], [0, 0, 1])
const near = (a, b) => assert.ok(Math.abs(a-b) < 0.008, `${a} vs ${b}`)

test('the identical east buffer cannot cover the fitted frontage', () => {
  assert.equal(match([4825, 6163], 2418104090).index.length, 0)
})

test('main and lower rear deck in the measured strips', () => {
  near(top(5, 9), 12.91)
  near(top(7, 23.4), 10.71)
})

test('crest, ring, five-light arcade and landing on Eighth Avenue', () => {
  near(top(7.345,0.18),15.81)
  assert.equal(front(7.34,10.69).material,9.375)
  for (const x of [5.7,6.52,7.34,8.16,8.98]) assert.equal(front(x,7.04).material,9.375)
  near(top(6.1,-2.5),2.66)
  assert.ok(top(13,-2.5) < 1.1)
})

test('both stairs rise to the landing with sloping rails above the treads', () => {
  // At the 2013 screen most of each flight is hidden. Check the scan's
  // descending profile without requiring an exact count of unseen risers.
  for (const [x, height] of [[2.52,1.44],[4.28,2.51],[10.72,2.25],[13.25,0.94]]) {
    const tread = top(x,-2.5)
    assert.ok(Math.abs(tread-height)<0.2)
    const guard = top(x,-3.11)-tread
    assert.ok(guard>0.95 && guard<1.3)
  }
  assert.ok(top(0.8,-2.5)<top(2.5,-2.5))
  assert.ok(top(11.5,-2.5)>top(13.5,-2.5))
})

test('six round shafts frame five lights and two more divide the blue portal', () => {
  const mid = span*TILE/8192
  for (const [y, offsets] of [[7,[-2.05,-1.23,-0.41,0.41,1.23,2.05]],[4,[-0.94,0.94]]]) {
    for (const offset of offsets) {
      const x = mid+offset, center = front(x,y).depth
      assert.ok(center < -0.29)
      for (const dx of [-0.08,0.08]) assert.ok(front(x+dx,y).depth > center+0.025)
    }
  }
})

test('14th Street: all four high center lights above spandrels', () => {
  for (const d of [4.62, 8.85, 13.08, 17.31]) {
    const side = (y) => hit([-3, y, d], [1, 0, 0]).material
    assert.equal(side(10.1), 9.375)
    assert.equal(side(7), 0)
    assert.equal(side(5), 9.375)
  }
})

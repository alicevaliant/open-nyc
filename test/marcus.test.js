import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { marcus, marcusClearing } from '../src/marcus.js'
import { buildTile } from '../src/tiles.js'
import { walkSurface } from '../src/blocks.js'
import { indexSurface } from '../src/surfaces.js'
import { landing, stride } from '../src/walk.js'
import { places } from '../src/geo.js'

const batch = marcus()
const tile = gunzipSync(readFileSync(new URL('../public/harbor/14-4826-6154.gz', import.meta.url)))
const layers = buildTile(tile, 4826, 6154).map((b) => indexSurface(b.position, b.index))
const base = (x, z) => layers.reduce((h, q) => q(x, z, h), -2)
const walk = walkSurface('marcus', batch)
const sample = (x, z) => walk(x, z, base(x, z))
const c = Math.cos(0.506),
  s = Math.sin(0.506)
const at = (u, v) => [5063 + c * u - s * v, -10063 + s * u + c * v]

test('Mount Morris stays inside the park; retain the pool, field and both theater shells', () => {
  const { index, position, tint, detail } = batch
  assert.equal(position.length, tint.length)
  assert.equal(position.length, detail.length)
  assert.ok(index.length / 3 < 28000)
  for (const i of index) assert.ok(i * 3 + 2 < position.length)
  for (let i = 0; i < position.length; i += 3) {
    const x = position[i] - 5063,
      z = position[i + 2] + 10063,
      u = c * x + s * z,
      v = c * z - s * x
    assert.ok(
      u > -100 && u < 101 && v > -115 && v < 119 && position[i + 1] >= -2 && position[i + 1] < 42,
    )
  }
  for (const [u, v] of [
    [-9, -112],
    [-92, 56],
    [-84, -28],
    [-53, -28],
    [104, 42],
  ]) {
    const [x, z] = at(u, v)
    assert.equal(sample(x, z), base(x, z))
    if (base(x, z) <= 0) assert.equal(marcusClearing(x, z), false)
  }
  assert.equal(marcusClearing(...at(32.8, 5.6)), true)
  const solid = indexSurface(position, index)
  assert.ok(solid(5088.976, -10042.204) > 34)
  for (let i = 0; i < 16; i++) assert.ok(solid(...at(20 + i * 0.5, -7 + i * 0.49)) < 21)
})

function follow(path) {
  const [x, z] = at(...path[0])
  const p = { x, z, y: sample(x, z) + 1.68 }
  for (const point of path.slice(1)) {
    const [X, Z] = at(...point),
      dx = X - p.x,
      dz = Z - p.z,
      d = Math.hypot(dx, dz)
    p.yaw = Math.atan2(dx, -dz)
    for (let i = 0; i < Math.ceil(d); i++) stride(p, sample, 1, 0, d / Math.ceil(d))
    assert.ok(Math.hypot(X - p.x, Z - p.z) < 0.01, `blocked on approach to ${point}`)
  }
  return p.y - 1.68
}

test('Land beside the tower and cross the six steps between the flagstone terraces', () => {
  const entry = places.find((place) => place.walk === 'marcus')
  const p = landing([], entry, sample)
  assert.equal(p.x, entry.x)
  assert.ok(p.y > 22)
  assert.ok(
    Math.abs(
      follow([
        [20, -7],
        [23, -7],
        [23, -31],
      ]) - 19.55,
    ) < 0.05,
  )
})

test('Climb from 120th Street through the small round lookout; descend via Madison Avenue', () => {
  const south = [
    [-23.7, 116.6],
    [-23.7, 110],
    [-21.9, 104.8],
    [-18.5, 99.8],
    [-13.2, 96.3],
    [-8.4, 94.7],
    [1.2, 95.1],
    [7, 96],
    [7, 91],
    [9.4, 79],
    [2.5, 68.5],
    [-1.9, 55.9],
    [1, 45],
    [1, 36],
    [-2, 20],
    [5.5, 20],
    [8.8, 20],
    [8.8, 28],
    [11.5, 28],
    [23, 28],
  ]
  const east = [
    [23, 28],
    [23, 30.8],
    [37.8, 30.8],
    [37.8, 22.5],
    [40, 12],
    [48, 4.4],
    [53.3, 1.5],
    [56.2, 13.3],
    [58.7, 28],
    [60, 43],
    [60, 51],
    [64, 58],
    [71.4, 53],
    [73, 41],
    [79, 32],
    [84, 29],
    [89.9, 27.3],
    [94, 26],
  ]
  assert.ok(follow(south) > 20)
  assert.ok(follow(east) < -0.6)
})

test('Both aisles pass under the Richard Rodgers amphitheater sunshades', () => {
  for (const sign of [-1, 1]) {
    const aisle = [33, 45.9].map((r) => [-105 + r * Math.cos(0.142), -28 + sign * r * Math.sin(0.142)])
    assert.ok(follow(aisle) > 1)
    assert.ok(follow(aisle.reverse()) < -0.6)
  }
})

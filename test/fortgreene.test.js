import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { fortgreene, inFortGreene } from '../src/fortgreene.js'
import { buildLayers, decode } from '../src/tiles.js'
import { indexSurface } from '../src/surfaces.js'
import { landing, stride } from '../src/walk.js'
import { shellFor } from '../src/inventory.js'
import { places, TILE } from '../src/geo.js'
import { walkSurface } from '../src/blocks.js'

const batch = fortgreene()
const map = decode(
  gunzipSync(readFileSync(new URL('../public/harbor/14-4825-6161.gz', import.meta.url))),
)
const layers = buildLayers(map, 4825, 6161, () => null, undefined, undefined, {
  replacement: shellFor('4825,6161'),
}).map((b) => indexSurface(b.position, b.index))
const base = (x, z) => layers.reduce((h, q) => q(x, z, h), -2)
const walk = walkSurface('fortgreene', batch)
const sample = (x, z) => walk(x, z, base(x, z))
const solid = indexSurface(batch.position, batch.index)

test('Fort Greene stays inside the tile park, preserving street trees, courts and visitor center', () => {
  const { position, index, tint, detail, trees } = batch
  assert.equal(position.length, tint.length)
  assert.equal(position.length, detail.length)
  assert.ok(index.length / 3 < 32000)
  assert.equal(trees.length, 148)
  for (const { x, y, z } of trees) assert.ok(Math.abs(walk(x, z) - y) < 0.01)
  assert.ok(index.every((i) => i * 3 + 2 < position.length))
  const park = map.landcover.feature(7)
  assert.equal(park.id, 205121382)
  const [ring] = park.loadGeometry()
  for (let i = 0; i < position.length; i += 3) {
    const x = (position[i] / TILE - 1) * park.extent,
      z = (position[i + 2] / TILE - 1) * park.extent
    let winding = 0
    for (let j = 1; j < ring.length; j++) {
      const a = ring[j - 1],
        b = ring[j]
      const cross = (b.x - a.x) * (z - a.y) - (x - a.x) * (b.y - a.y)
      if (a.y <= z && z < b.y && cross > 0) winding++
      if (b.y <= z && z < a.y && cross < 0) winding--
    }
    assert.equal(winding, 1, `vertex outside park ${position[i]},${position[i + 2]}`)
    assert.ok(position[i + 1] >= -2 && position[i + 1] < 60)
  }
  assert.ok(inFortGreene(2393.77, 2467.09))
  assert.ok(inFortGreene(2320.4, 2380.21))
  for (const [x, z] of [
    [2227, 2444],
    [2350, 2298],
    [2308, 2386],
    [2407, 2607],
    [2461, 2419],
  ]) {
    assert.equal(inFortGreene(x, z), false)
    assert.equal(solid(x, z), -Infinity)
  }
  assert.ok(base(2461, 2419) > 6)
  assert.ok(base(2393.77, 2467.09) < 0)
})

function follow(path) {
  const [x, z] = path[0]
  const p = { x, z, y: sample(x, z) + 1.68 }
  for (const point of path.slice(1)) {
    const [X, Z] = point,
      dx = X - p.x,
      dz = Z - p.z,
      d = Math.hypot(dx, dz)
    p.yaw = Math.atan2(dx, -dz)
    for (let i = 0; i < Math.ceil(d); i++) stride(p, sample, 1, 0, d / Math.ceil(d))
    assert.ok(Math.hypot(X - p.x, Z - p.z) < 0.01, `blocked on approach to ${point}`)
  }
  return p.y - 1.68
}

// Rounded world coordinates of the six OMT steps lines (feature 1803324270).
const ne = [
  [2325, 2385],
  [2334, 2393],
  [2347, 2406],
  [2357, 2415],
  [2369, 2426],
  [2378, 2435],
]
const sw = [
  [2308, 2403],
  [2317, 2411],
  [2330, 2424],
  [2340, 2433],
  [2352, 2444],
  [2362, 2453],
]

test('Both approaches resolve into 100 distinct six-inch risers, not ramps', () => {
  for (const [[x, z], [a, b]] of [
    [
      [2320.4, 2380.21],
      [2379, 2436],
    ],
    [
      [2304, 2399],
      [2363, 2454],
    ],
  ]) {
    let prev = sample(x, z),
      steps = 0
    for (let k = 1; k <= 800; k++) {
      const y = sample(x + ((a - x) * k) / 800, z + ((b - z) * k) / 800)
      if (y - prev > 0.1) {
        assert.ok(Math.abs(y - prev - 0.1524) < 0.01)
        steps++
      }
      prev = y
    }
    assert.equal(steps, 100)
  }
})

test('Corner eagles and canopy sit above the walkable plaza', () => {
  for (const [x, z] of [
    [2437.94, 2465.54],
    [2392.93, 2422.9],
    [2395.16, 2510.7],
    [2350.15, 2468.06],
  ]) {
    assert.ok(solid(x, z) > 18)
    assert.ok(Math.abs(sample(x, z) - 15.11) < 0.02)
  }
  const tree = batch.trees.find(({ x, z }) => Math.hypot(x - 2422.62, z - 2461.36) < 0.01)
  assert.ok(tree && tree.y + tree.height > 20)
  assert.ok(Math.abs(solid(tree.x, tree.z) - tree.y) < 0.01)
  assert.ok(Math.abs(sample(2422.62, 2461.36) - 14.61) < 0.02)
})

test('Walk from the registered northwest entry up both runs and return, crossing the landings', () => {
  const spot = places.find((p) => p.walk === 'fortgreene')
  const start = landing([], spot, sample)
  assert.equal(start.x, spot.x)
  assert.equal(start.z, spot.z)
  assert.ok(Math.abs(start.y - 0.9) < 0.01)
  for (const [line, foot, top] of [
    [ne, [start.x, start.z], [2402, 2458]],
    [sw, [2304, 2399], [2386, 2476]],
  ]) {
    const path = [foot, ...line, top]
    assert.ok(Math.abs(follow(path) - 14.46) < 0.02)
    assert.ok(Math.abs(follow(path.toReversed()) + 0.78) < 0.02)
    for (const [i, j, h] of [
      [1, 2, 4.25],
      [3, 4, 9.43],
    ]) {
      for (let k = 2; k < 9; k++) {
        const p = line[i].map((a, n) => a + ((line[j][n] - a) * k) / 10)
        assert.ok(Math.abs(sample(...p) - h) < 0.02)
      }
    }
  }
  assert.ok(
    Math.abs(
      follow([
        [2343, 2402],
        [2326, 2420],
      ]) - 4.25,
    ) < 0.02,
  )
  assert.ok(
    Math.abs(
      follow([
        [2347, 2439],
        [2364, 2421],
      ]) - 9.43,
    ) < 0.02,
  )
})

test('Monument is centered at the mapped POI, with urn above the walk ceiling and walkable hillside exits', () => {
  assert.ok(Math.abs(solid(2393.77, 2467.09) - 58.86) < 0.02)
  assert.ok(sample(2393.77, 2467.09) < 16.5)
  assert.ok(
    Math.abs(
      follow([
        [2445, 2413],
        [2436, 2423],
        [2420, 2440],
        [2402, 2458],
      ]) - 14.46,
    ) < 0.02,
  )
  assert.ok(
    Math.abs(
      follow([
        [2386, 2476],
        [2348, 2515],
      ]) - 14.46,
    ) < 0.02,
  )
})

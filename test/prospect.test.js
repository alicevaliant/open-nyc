import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { prospect } from '../src/prospect.js'
import { buildLayers, decode } from '../src/tiles.js'
import { shellFor } from '../src/inventory.js'
import { walkSurface, streetCanopy } from '../src/blocks.js'
import { indexSurface } from '../src/surfaces.js'
import { landing, stride } from '../src/walk.js'
import { places } from '../src/geo.js'

const tile = decode(
  gunzipSync(readFileSync(new URL('../public/harbor/14-4825-6163.gz', import.meta.url))),
)
const key = '4825,6163'
const layers = buildLayers(tile, 4825, 6163, () => null, undefined, undefined, {
  replacement: shellFor(key),
})
const surfaces = layers.map(({ position, index }) => indexSurface(position, index))
const base = (x, z) => surfaces.reduce((y, f) => f(x, z, y), -2)
const site = prospect()
const walk = walkSurface('prospect', site)
const sample = (x, z) => walk(x, z, base(x, z))
const angle = Math.atan2(3.62, 31),
  c = Math.cos(angle),
  s = Math.sin(angle)
const at = (u, v) => [3258.9 + c * u - s * v, 5911.9 + s * u + c * v]

test('Boathouse trunks block walkers without drawing duplicate caps', () => {
  const { trees, position, index } = site
  const rendered = indexSurface(position, index)
  assert.equal(trees.length, 18)
  for (const { x, y, z } of trees) {
    assert.ok(Math.abs(rendered(x, z, base(x, z)) - y) < 0.01)
    assert.ok(Math.abs(sample(x, z) - 1.65) < 0.01)
    assert.ok(rendered(x, z) < 1.65 - 0.1)
  }
})

test('Boathouse replaces its own shell; keep open water, adjacent buildings and the bridle path', () => {
  const { position, tint, detail, index } = site
  assert.equal(position.length, tint.length)
  assert.equal(position.length, detail.length)
  assert.ok(index.length / 3 < 28000)
  for (const i of index) assert.ok(i * 3 + 2 < position.length)
  for (let i = 0; i < position.length; i += 3) {
    const [x, y, z] = position.subarray(i, i + 3)
    assert.ok(x > 3174 && x < 3293 && z > 5840 && z < 5981 && y >= -2 && y < 18)
  }
  assert.ok(base(...at(0, 0)) < 0)
  assert.ok(sample(...at(0, 0)) > 2)
  const full = indexSurface(position, index)
  assert.ok(full(...at(0, 0)) > 12)
  // Another rectangle in the same 233-ring building feature (2418103790).
  assert.equal(sample(3546, 5807), 12)
  assert.equal(sample(3264, 5811), 4)
  assert.equal(sample(3227, 5922), 0)
  assert.equal(sample(3294, 5905.9), base(3294, 5905.9))
  const crowns = streetCanopy(key, layers[0].crowns.slice())
  for (let i = 0; i < crowns.length; i += 4)
    assert.ok(sample(crowns[i], crowns[i + 2]) < 0.5 || full(crowns[i], crowns[i + 2]) === -Infinity)
})

function follow(p, route) {
  for (const [x, z] of route) {
    const dx = x - p.x,
      dz = z - p.z,
      d = Math.hypot(dx, dz),
      n = Math.ceil(d)
    p.yaw = Math.atan2(dx, -dz)
    for (let i = 0; i < n; i++) stride(p, sample, 1, 0, d / n)
    assert.ok(Math.hypot(x - p.x, z - p.z) < 0.01, `Blocked approaching ${x},${z}`)
  }
  return p.y - 1.68
}
const bridge = places.find((p) => p.walk === 'prospect')

test('Land on Lullwater Bridge, follow the south trail, climb to the arcade and descend to the dock', () => {
  const p = landing([], bridge, sample)
  assert.equal(p.x, bridge.x)
  assert.equal(p.z, bridge.z)
  const quay = follow(p, [
    [3212.065, 5944.83],
    [3214.5, 5951.6],
    [3219.8, 5959.8],
    [3232, 5959.8],
    [3245.6, 5954.8],
    [3260.9, 5945.7],
    [3264.6, 5944.4],
    at(9.6, 29),
    at(9.6, 17.5),
    at(-10, 17.5),
    at(-10, 0),
  ])
  assert.ok(Math.abs(quay - 1.36) < 0.03)
  assert.ok(Math.abs(follow(p, [at(-19, 0)]) - 0.24) < 0.03)
  const north = follow(p, [
    at(-10, 0),
    at(-10, -17.5),
    at(9.6, -17.5),
    at(9.6, -29),
    at(4.01, -37.94),
    at(-2.86, -49.9),
  ])
  assert.ok(Math.abs(north + 0.9) < 0.04)
})

test('North bridge approach works uphill and downhill', () => {
  const p = landing([], bridge, sample)
  const route = [
    [3204.82, 5924.46],
    [3201.9, 5916],
    [3193.5, 5908.2],
  ]
  assert.ok(Math.abs(follow(p, route) + 0.76) < 0.03)
  assert.ok(Math.abs(follow(p, [route[1], route[0], [bridge.x, bridge.z]]) - 1.94) < 0.03)
})

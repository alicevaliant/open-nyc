import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { coney, coneyClearing } from '../src/coney.js'
import { buildLayers, decode } from '../src/tiles.js'
import { shellFor } from '../src/inventory.js'
import { walkSurface } from '../src/blocks.js'
import { indexSurface } from '../src/surfaces.js'
import { landing, stride } from '../src/walk.js'
import { places, rad } from '../src/geo.js'

const data = gunzipSync(readFileSync(new URL('../public/harbor/14-4824-6168.gz', import.meta.url)))
const tile = buildLayers(decode(data), 4824, 6168, () => null, undefined, undefined, {
  replacement: shellFor('4824,6168'),
}).map((t) => indexSurface(t.position, t.index))
const batch = coney(),
  query = walkSurface('coney', batch),
  solid = indexSurface(batch.position, batch.index)
const base = (x, z) => tile.reduce((h, g) => g(x, z, h), -2)
const c = Math.cos(-8.81 * rad),
  s = Math.sin(-8.81 * rad)
const at = (u, v) => [1646.087 + c * u - s * v, 15675.394 + s * u + c * v]
const sample = (x, z) => query(x, z, base(x, z))
const place = places.find((p) => p.walk === 'coney')

test('The boardwalk entry looks toward the crown across an unobstructed deck', () => {
  const p = landing([], place, sample)
  assert.equal(p.x, place.x)
  assert.equal(p.z, place.z)
  assert.ok(Math.abs(p.y - 3.27) < 0.001)
  for (let d = 0; d < 116; d += 0.25) {
    const x = p.x + d * Math.sin(p.yaw),
      z = p.z - d * Math.cos(p.yaw)
    assert.ok(solid(x, z, base(x, z)) < p.y - d * Math.tan(p.pitch))
  }
  assert.ok(
    Math.hypot(p.x + 136 * Math.sin(p.yaw) - 1646.087, p.z - 136 * Math.cos(p.yaw) - 15675.394) < 1,
  )
})

test('A single sculpted Jump replaces the extrusion, keeping the pier, pavilions, service loop and sea', () => {
  const { position, index, tint, detail, walkIndex } = batch
  assert.equal(position.length, tint.length)
  assert.equal(position.length, detail.length)
  assert.ok(index.length / 3 < 30000 && walkIndex.length < index.length)
  assert.ok(detail.some((v, i) => i % 3 === 2 && v === 9))
  for (const i of index) assert.ok(3 * i + 2 < position.length)
  for (let i = 0; i < position.length; i += 3) {
    const x = position[i],
      y = position[i + 1],
      z = position[i + 2]
    assert.ok(x > 1570 && x < 1840 && z > 15635 && z < 15852 && y >= -2 && y < 77)
    // One outer drop frame passes over the small pavilion south of the Jump.
    const roof = base(x, z)
    if (roof > 1.5) assert.ok(y - roof > 65, `overlaps building near ${x}, ${z}`)
  }
  assert.ok(base(...at(0, 0)) < 0)
  assert.ok(solid(...at(0, 0)) > 75)
  assert.ok(sample(...at(0, 0)) > 3 && sample(...at(0, 0)) < 4)
  for (const p of [
    [0, 0],
    [31, 14],
    [130, 39],
  ])
    assert.ok(coneyClearing(...at(...p)))
  for (const p of [
    [-28, -1],
    [98, 58],
    [98, 8],
    [12, 199],
    [29.4, 185],
  ]) {
    assert.equal(sample(...at(...p)), base(...at(...p)))
    assert.ok(!coneyClearing(...at(...p)))
  }
  assert.equal(base(...at(12, 199)), 0)
  assert.ok(base(...at(98, 58)) > 7)
  assert.equal(base(...at(29.4, 185)), 1.5)
  assert.ok(Math.abs(sample(...at(69, 90)) + 1.31) < 0.01)
})

const routes = {
  boardwalk: [
    [-72, 37.4],
    [165, 37.4],
  ],
  pier: [
    [27, 37],
    [27.2, 49.6],
    [29.1, 170],
    [29.2, 181],
  ],
  eastSand: [
    [69, 37],
    [69, 72],
    [69, 162],
  ],
  westSand: [
    [-29, 37],
    [-29, 72],
    [-29, 162],
  ],
  loop: [
    [-11, 37],
    [-16, 22],
    [-16, 1],
    [-12, -10],
    [10, -12],
    [21, -10],
    [21, -4],
    [21, 15],
    [21, 37],
  ],
  kensington: [
    [127, 37],
    [127, 11],
    [127, -10],
  ],
  westSpur: [
    [-56, 37],
    [-56, 23],
    [-35, 23],
  ],
  stadium: [
    [31, 37],
    [31, 5],
    [26, -9],
    [19.6, -16.9],
    [13.9, -24.6],
    [10.2, -33.5],
  ],
  pavilion: [
    [112, 37],
    [112, 17.63],
    [109.69, 17.63],
  ],
}
function walk(line) {
  const [x, z] = at(...line[0]),
    p = { x, z, y: sample(x, z) + 1.68 }
  for (const [u, v] of line.slice(1)) {
    const [X, Z] = at(u, v),
      d = Math.hypot(X - p.x, Z - p.z)
    p.yaw = Math.atan2(X - p.x, p.z - Z)
    for (let i = 0; i < d; i += 0.25) stride(p, sample, 1, 0, Math.min(0.25, d - i))
    assert.ok(Math.hypot(X - p.x, Z - p.z) < 0.01, `blocked approaching ${u},${v}`)
  }
}

test('Walk both ways along Riegelmann and between the park, city paths, pier and sand', () => {
  for (const line of Object.values(routes)) {
    walk(line)
    walk(line.toReversed())
  }
})

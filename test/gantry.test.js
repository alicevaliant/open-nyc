import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { gantry, gantryClearing } from '../src/gantry.js'
import { buildLayers, decode } from '../src/tiles.js'
import { shellFor } from '../src/inventory.js'
import { walkSurface, streetCanopy } from '../src/blocks.js'
import { indexSurface } from '../src/surfaces.js'
import { landing, stride } from '../src/walk.js'
import { places, rad, TILE } from '../src/geo.js'

const batch = gantry(),
  query = walkSurface('gantry', batch),
  solid = indexSurface(batch.position, batch.index)
const tiles = [4825, 4826].map((tx) => {
  const data = gunzipSync(readFileSync(new URL(`../public/harbor/14-${tx}-6158.gz`, import.meta.url)))
  return buildLayers(decode(data), tx, 6158, () => null, undefined, undefined, {
    replacement: shellFor(`${tx},6158`),
  }).map((t) => indexSurface(t.position, t.index))
})
const c = Math.cos(14 * rad),
  s = Math.sin(14 * rad)
const at = (u, v) => [3785 + c * u - s * v, -3440 + s * u + c * v]
const base = (x, z) => tiles[x < 2 * TILE ? 0 : 1].reduce((h, g) => g(x, z, h), -2)
const sample = (x, z) => query(x, z, base(x, z))

test('Both freight slips retain open water beneath the machinery houses, with public paths and streets intact', () => {
  const { position, tint, detail, index, walkIndex } = batch
  assert.equal(position.length, tint.length)
  assert.equal(detail.length, tint.length)
  assert.ok(index.length / 3 < 30000 && walkIndex.length < index.length)
  assert.ok(detail.some((v, i) => i % 3 === 2 && v === 9))
  for (const i of index) assert.ok(3 * i + 2 < position.length)
  for (let i = 0; i < position.length; i += 3) {
    const [x, y, z] = position.subarray(i, i + 3)
    assert.ok(x > 3640 && x < 3855 && z > -3490 && z < -3290 && y >= -2 && y < 21)
  }
  for (const pt of [
    [25.7, -7],
    [25.7, 11],
    [-29, 84],
    [-29, 99],
  ]) {
    const [x, z] = at(...pt)
    assert.ok(base(x, z) < 1)
    assert.ok(solid(x, z) > 17)
    assert.ok(sample(x, z) < 1)
    assert.ok(gantryClearing(x, z))
  }
  const [u, v] = at(55, 7),
    [a, b] = at(62, 38)
  const crown = new Float32Array([u, 0, v, 5, a, 0, b, 5])
  const outside = crown.slice(4)
  assert.deepEqual(streetCanopy('4826,6158', crown), outside)
  assert.ok(sample(...at(25.7, 0.5)) > 1)
  for (const pt of [
    [-8, -8],
    [-20, 52],
    [-36, 90],
    [62.4, 38.8],
    [8, 119],
    [68, 90],
  ]) {
    const [x, z] = at(...pt)
    assert.equal(sample(x, z), base(x, z))
  }
  for (const pt of [
    [62.4, 38.8],
    [8, 119],
    [68, 90],
  ])
    assert.ok(!gantryClearing(...at(...pt)))
})

test('Gantry Plaza landing looks through the seating aisle toward the central operating cabin', () => {
  const site = places.find((p) => p.walk === 'gantry')
  const p = landing([], site, sample)
  assert.equal(p.x, site.x)
  assert.equal(p.z, site.z)
  assert.ok(Math.abs(p.y - 0.98) < 0.01)
  for (let d = 0; d < 25; d += 0.1) {
    const x = p.x + d * Math.sin(p.yaw),
      z = p.z - d * Math.cos(p.yaw)
    assert.ok(solid(x, z) < p.y - d * Math.tan(p.pitch), `obstruction at ${d}`)
  }
})

test('Pier boards fit all three decks and stay inside the café corner', () => {
  const { position, detail, walkIndex } = batch
  const boards = []
  let area = 0
  for (let i = 0; i < walkIndex.length; i += 3) {
    const a = walkIndex[i] * 3,
      b = walkIndex[i + 1] * 3,
      d = walkIndex[i + 2] * 3
    if (detail[a + 2] !== -7) continue
    boards.push(walkIndex[i], walkIndex[i + 1], walkIndex[i + 2])
    const u = position[b] - position[a],
      v = position[b + 2] - position[a + 2],
      x = position[d] - position[a],
      z = position[d + 2] - position[a + 2]
    assert.ok(u * z - v * x > 0, 'inverted or pinched board')
    area += (u * z - v * x) / 2
  }
  // Plan areas of the three original authored outlines (including the gate tab).
  assert.ok(Math.abs(area - (1828.685 + 535.37 + 787.65)) < 0.05)
  const timber = indexSurface(position, boards)
  for (const [u, v] of [
    [-25.99, 23],
    [-26, 22.45],
    [-8, -8],
    [-40, 74],
    [-67, 109],
  ]) {
    const pt = at(u, v)
    assert.equal(timber(...pt), -Infinity)
    assert.equal(sample(...pt), base(...pt))
  }
  for (const [u, v, h] of [
    [-26, 24, 0.54],
    [26, 31, 0.54],
    [-41, 74, 1.14],
    [-60, 108, 1.14],
  ])
    assert.ok(Math.abs(timber(...at(u, v)) - h) < 0.001)
})

test('The guarded neck stays open to the bowed bridge and inland path', () => {
  for (const v of [31.5, 34, 36.25]) {
    const floor = sample(...at(26, v))
    assert.ok(floor > 0.54 && floor < 0.56)
    for (const u of [23.2, 28.8]) assert.ok(sample(...at(u, v)) > floor + 1)
    for (const u of [23.6, 28.4]) assert.ok(Math.abs(sample(...at(u, v)) - floor) < 0.01)
  }
  assert.ok(sample(...at(28.8, 39)) < 0.6)
  assert.ok(sample(...at(23.2, 40)) < 0.85)
})

test('Rail heads stay low and continuous at the break from planking to inclined apron', () => {
  for (const v of [-11, -7, 11, 15]) {
    const deck = sample(...at(29.98, v)),
      apron = sample(...at(30.02, v))
    assert.ok(deck > 0.58 && deck < 0.61)
    assert.ok(Math.abs(apron - deck) < 0.005)
  }
})

const routes = {
  overlook: [
    [42.4, -41.5],
    [42.9, -30],
    [45.2, -22.7],
    [30, -22],
    [-53.7, -22.7],
  ],
  plaza: [
    [55, 2],
    [29, 2],
    [29, -7],
    [21, -7],
    [21, -22],
    [30, -22],
  ],
  cafe: [
    [21, -22],
    [21, 25],
    [-22, 25],
  ],
  inlet: [
    [26, 25],
    [26, 38.8],
    [21.3, 41],
    [16, 43.8],
    [11.4, 47.2],
    [7.9, 51.3],
    [4.8, 56],
    [2.3, 60.5],
    [-0.6, 65.8],
  ],
  sun: [
    [-0.6, 65.8],
    [-23.2, 65.8],
    [-23.1, 70],
    [-44, 69.8],
    [-44, 73],
    [-76.9, 73.1],
  ],
  garden: [
    [-0.4, 65.7],
    [-1.9, 74.5],
    [-2.4, 82],
    [-1.8, 86.1],
    [-2.6, 90.5],
    [-2.5, 102.1],
    [-9.2, 108.9],
    [-11.3, 113.6],
    [-11.4, 116.9],
    [-19, 116.5],
  ],
  rails: [
    [-2.6, 90.5],
    [-18.3, 111.7],
    [-19, 116.5],
  ],
  fishing: [
    [-5.2, 117.3],
    [-11.4, 116.9],
    [-19, 116.5],
    [-24.1, 114.5],
    [-104.6, 115.5],
  ],
  shore: [
    [-19, 116.5],
    [-21, 123.1],
    [-20.6, 139.8],
  ],
  return: [
    [-1.8, 86.1],
    [8.8, 86],
    [9.2, 70.3],
    [17.6, 64.9],
    [24.6, 57.1],
    [29.3, 53.6],
    [29, 39.2],
    [41.6, 33.8],
    [54, 23.8],
    [57, 16],
    [56, 1],
  ],
}
function walk(route) {
  const [x, z] = at(...route[0]),
    p = { x, z, y: sample(x, z) + 1.68 }
  for (const [u, v] of route.slice(1)) {
    const [X, Z] = at(u, v),
      length = Math.hypot(X - p.x, Z - p.z)
    p.yaw = Math.atan2(X - p.x, p.z - Z)
    for (let d = 0; d < length; d += 0.25) {
      stride(p, sample, 1, 0, Math.min(0.25, length - d))
      const err = Math.abs(Math.hypot(p.x - X, p.z - Z) - Math.max(0, length - d - 0.25))
      assert.ok(err < 0.01, `Blocked after ${d} m heading to ${u},${v}`)
    }
  }
}
for (const [name, path] of Object.entries(routes))
  test(`Gantry Plaza: ${name} walk clears in both directions`, () => {
    walk(path)
    walk(path.toReversed())
  })

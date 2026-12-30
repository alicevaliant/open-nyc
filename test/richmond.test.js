import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { richmond, richmondClearing } from '../src/richmond.js'
import { buildLayers, decode } from '../src/tiles.js'
import { shellFor } from '../src/inventory.js'
import { walkSurface, streetCanopy } from '../src/blocks.js'
import { indexSurface } from '../src/surfaces.js'
import { landing, stride } from '../src/walk.js'
import { places, rad } from '../src/geo.js'

const data = gunzipSync(readFileSync(new URL('../public/harbor/14-4817-6168.gz', import.meta.url)))
const layers = buildLayers(decode(data), 4817, 6168, () => null, undefined, undefined, {
  replacement: shellFor('4817,6168'),
}).map((b) => indexSurface(b.position, b.index))
const base = (x, z) => layers.reduce((h, q) => q(x, z, h), -2)
const batch = richmond(),
  full = indexSurface(batch.position, batch.index),
  detail = walkSurface('richmond', batch)
const ground = (x, z) => detail(x, z, base(x, z))
const c = Math.cos(10 * rad),
  s = Math.sin(10 * rad)
const at = (u, v) => [-11960 + c * u + s * v, 15886 - s * u + c * v]

test('Both courthouse halves and the L-shaped museum replace only their own footprints', () => {
  const { position, index, walkIndex, tint, detail } = batch
  assert.equal(position.length, tint.length)
  assert.equal(position.length, detail.length)
  assert.ok(walkIndex.length < index.length && index.length / 3 < 30000)
  assert.ok(detail.some((v, i) => i % 3 === 2 && v === 9))
  for (const i of index) assert.ok(3 * i + 2 < position.length)
  for (let i = 0; i < position.length; i += 3) {
    const [x, y, z] = position.subarray(i, i + 3)
    assert.ok(x > -12015 && x < -11928 && z > 15828 && z < 15928 && y >= -2 && y < 20)
  }
  for (const pt of [
    [-11, 15],
    [11, 15],
    [0, 21],
    [-28, -20],
    [-12, -33],
  ]) {
    const p = at(...pt)
    assert.ok(base(...p) < 0 && ground(...p) >= 0 && full(...p) > 7)
    assert.ok(richmondClearing(...p))
  }
  for (const pt of [
    [13, -30],
    [22, -54],
    [-29, -66],
  ]) {
    const p = at(...pt)
    assert.ok(base(...p) > 4)
    assert.equal(full(...p), -Infinity)
    assert.ok(!richmondClearing(...p))
  }
  for (const pt of [
    [0, -70],
    [2.7, 43],
    [-29, 24],
  ]) {
    const p = at(...pt)
    assert.equal(ground(...p), base(...p))
    assert.ok(!richmondClearing(...p))
  }
})

test('Court Place lands at grade with a clear approach to the courthouse', () => {
  const target = places.find((p) => p.walk === 'richmond')
  const p = landing([], target, ground)
  assert.equal(p.x, target.x)
  assert.equal(p.z, target.z)
  assert.ok(Math.abs(p.y - 0.78) < 0.01)
  for (let d = 0; d < 31.5; d += 0.1) {
    const x = p.x + d * Math.sin(p.yaw),
      z = p.z - d * Math.cos(p.yaw)
    assert.ok(full(x, z) < p.y - d * Math.tan(p.pitch))
  }
  const kept = new Float32Array([-11830, 0, 15886, 8])
  const crowns = new Float32Array([p.x, 0, p.z, 8, ...kept])
  assert.deepEqual(streetCanopy('4817,6168', crowns), kept)
  assert.ok(full(...at(0, 14)) > 18)
  assert.ok(ground(...at(2.03, 8.13)) > 1.6)
})

function walk(route) {
  const [x, z] = at(...route[0]),
    p = { x, z, y: ground(x, z) + 1.68 }
  for (const [u, v] of route.slice(1)) {
    const [X, Z] = at(u, v),
      d = Math.hypot(X - p.x, Z - p.z)
    p.yaw = Math.atan2(X - p.x, p.z - Z)
    for (let i = 0; i < d; i += 0.25) stride(p, ground, 1, 0, Math.min(0.25, d - i))
    assert.ok(Math.hypot(X - p.x, Z - p.z) < 0.01, `blocked toward ${u},${v} at ${p.x},${p.z}`)
  }
}

test('Court Place and the east fork meet the lawn without a drop off the paving', () => {
  // The 4 m Court Place paving and the 2 m flanking footways stay at map grade.
  for (const [x, z] of [
    [-0.11, -24.5],
    [-7.4, -24.5],
    [7.15, -24.5],
    [7.2, -5],
    [16, -9.48],
  ]) {
    const p = at(x, z)
    assert.ok(Math.abs(base(...p) + 0.9) < 0.001)
    assert.equal(ground(...p), base(...p))
  }
  // Step off both branches while leaving clearance for the adjacent walls.
  for (const route of [
    [
      [-7.4, -25.3],
      [8.75, -25.3],
    ],
    [
      [7.2, -39],
      [9.2, -39],
    ],
    [
      [16, -8],
      [16, -11.6],
    ],
  ]) {
    walk(route)
    walk(route.toReversed())
  }
  for (const p of [
    [8.3, -40],
    [8.3, -25],
    [15, -10.75],
    [6, -5], // Former T-junction between lawn panels
  ])
    assert.ok(Math.abs(ground(...at(...p)) + 0.99) < 0.001)
  for (const x of [-6.3, -2.25, 2.02, 6.05]) {
    const h = ground(...at(x, -24.5))
    assert.ok(h > -0.99 && h < -0.9)
  }
})

test('Both flights, portico, museum stoop and mapped pedestrian approaches are passable both ways', () => {
  assert.ok(Math.abs(ground(...at(0, 10)) - 1.01) < 0.01)
  assert.ok(Math.abs(ground(...at(-26.1, -14.9)) + 0.11) < 0.01)
  for (const route of [
    [
      [0, -63],
      [0, 0],
      [0, 10.9],
      [-5, 10.9],
      [5, 10.9],
    ],
    [
      [-23.17, 4.72],
      [24, 5.11],
    ],
    [
      [-37.15, -12.46],
      [-23.33, -10.02],
      [-8.67, -9.73],
    ],
    [
      [-30, 0],
      [25, 0],
    ],
    [
      [2.7, 60],
      [2.5, 42],
      [0, 31],
      [0, 26.5],
    ],
    [
      [-19, 4.5],
      [-18.7, -10],
      [-26.1, -10],
      [-26.1, -14.8],
    ],
    [
      [-7, -55],
      [-7.5, -10.5],
      [0, 0],
    ],
    [
      [7.3, -52],
      [7.2, -10],
      [7, 0],
    ],
  ]) {
    walk(route)
    walk(route.toReversed())
  }
})

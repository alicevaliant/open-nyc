import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { armyp, armypClearing } from '../src/armyp.js'
import { buildLayers, decode } from '../src/tiles.js'
import { indexSurface } from '../src/surfaces.js'
import { walkSurface } from '../src/blocks.js'
import { landing, stride } from '../src/walk.js'
import { shellFor } from '../src/inventory.js'

const data = gunzipSync(readFileSync(new URL('../public/harbor/14-4825-6162.gz', import.meta.url)))
const tile = buildLayers(decode(data), 4825, 6162, () => null, undefined, undefined, {
  replacement: shellFor('4825,6162'),
}).map((t) => indexSurface(t.position, t.index))
const batch = armyp()
const query = walkSurface('armyp', batch)
const solid = indexSurface(batch.position, batch.index)
const base = (x, z) => tile.reduce((h, g) => g(x, z, h), -2)
const sample = (x, z) => query(x, z, base(x, z))

// World coordinates of the landmarks.
const arch = [2868.78, 4559.1]
const fountain = [2852.7, 4457.9]

test('Grand Army Plaza replaces the arch shells and pond, staying inside the tile', () => {
  const { position, index, tint, detail, walkIndex } = batch
  assert.equal(position.length, tint.length)
  assert.equal(detail.length, position.length)
  assert.ok(index.length / 3 < 36000)
  assert.ok(walkIndex.length < index.length)
  assert.ok(
    detail.some((v, i) => i % 3 === 2 && v === 9),
    'glowing lamps',
  )
  assert.ok(
    detail.some((v, i) => i % 3 === 2 && v === 3),
    'fountain water',
  )
  for (const i of index) assert.ok(3 * i + 2 < position.length)
  for (let i = 0; i < position.length; i += 3) {
    const [x, y, z] = position.subarray(i, i + 3)
    assert.ok(x > 2800 && x < 2930 && z > 4400 && z < 4640 && y >= -2 && y < 32)
  }
  assert.ok(armypClearing(...arch))
  assert.ok(armypClearing(...fountain))
  // The arch shell is replaced: no 24 m building remains at the arch.
  assert.ok(base(...arch) < 0)
  // The pond is replaced by the fountain's own water basin.
  assert.ok(base(...fountain) < 0)
  for (const [x, z] of [
    [3000, 4558],
    [2853, 4400],
    [2800, 4558],
  ]) {
    assert.equal(armypClearing(x, z), false)
    assert.equal(solid(x, z), -Infinity)
  }
})

test('The arch stands 24 m tall with a walkable 15 m opening', () => {
  // Arch apex (quadriga) is above 24 m.
  assert.ok(solid(...arch) > 24)
  // The opening floor is at plaza grade and walkable.
  assert.ok(Math.abs(sample(...arch) - base(...arch)) < 0.5)
  // Walking through the opening north-south stays at grade.
  const p = { x: arch[0], z: arch[1] - 8, y: sample(arch[0], arch[1] - 8) + 1.68 }
  p.yaw = 0 // facing north (z decreases)
  for (let i = 0; i < 32; i++) stride(p, sample, 1, 0, 0.5)
  assert.ok(Math.abs(p.y - 1.68 - sample(arch[0], arch[1] + 8)) < 0.5)
})

test('The fountain basin is water with a raised pedestal', () => {
  // Water surface at the fountain center.
  assert.ok(solid(...fountain) > 0)
  // The pedestal rises above the water.
  assert.ok(solid(...fountain) > 4)
  // The basin rim is a low stone wall at the water level.
  const rim = [fountain[0] + 9, fountain[1]]
  assert.ok(Math.abs(solid(...rim) - 0.15) < 0.1)
})

test('Walk from the arch through the plaza to the fountain and back', () => {
  const route = [
    [2869, 4560],
    [2868, 4558],
    [2865, 4538],
    [2862, 4518],
    [2859, 4498],
    [2856, 4478],
    [2853, 4470],
    [2845, 4465],
    [2840, 4458],
  ]
  const [x, z] = route[0]
  const p = { x, z, y: sample(x, z) + 1.68 }
  for (const [X, Z] of route.slice(1)) {
    const d = Math.hypot(X - p.x, Z - p.z)
    p.yaw = Math.atan2(X - p.x, p.z - Z)
    for (let i = 0; i < d; i += 0.25) stride(p, sample, 1, 0, Math.min(0.25, d - i))
    assert.ok(Math.hypot(X - p.x, Z - p.z) < 0.01, `blocked at ${X},${Z}`)
  }
  for (const [X, Z] of route.toReversed().slice(1)) {
    const d = Math.hypot(X - p.x, Z - p.z)
    p.yaw = Math.atan2(X - p.x, p.z - Z)
    for (let i = 0; i < d; i += 0.25) stride(p, sample, 1, 0, Math.min(0.25, d - i))
    assert.ok(Math.hypot(X - p.x, Z - p.z) < 0.01, `blocked on return at ${X},${Z}`)
  }
})

test('The recommended entry lands on the plaza walkway facing the arch', () => {
  const target = {
    x: 2868.78,
    z: 4560,
    streetView: { yaw: 0, pitch: -0.05, entry: true, deck: -0.88 },
  }
  const entry = landing([], target, sample)
  assert.equal(entry.x, 2868.78)
  assert.equal(entry.z, 4560)
  assert.ok(Math.abs(entry.y - 0.8) < 0.01)
  assert.equal(entry.yaw, 0)
})

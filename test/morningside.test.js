import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { morningside } from '../src/morningside.js'
import { buildTile } from '../src/tiles.js'
import { walkSurface } from '../src/blocks.js'
import { indexSurface } from '../src/surfaces.js'
import { landing, stride } from '../src/walk.js'
import { places } from '../src/geo.js'

const batch = morningside()
const query = walkSurface('morningside', batch)
const tile = [4825, 4826].flatMap((x) => {
  const file = new URL(`../public/harbor/14-${x}-6154.gz`, import.meta.url)
  return buildTile(gunzipSync(readFileSync(file)), x, 6154).map((b) => indexSurface(b.position, b.index))
})
const base = (x, z) => tile.reduce((h, q) => q(x, z, h), -2)
const sample = (x, z) => query(x, z, base(x, z))
const entry = places.find((place) => place.walk === 'morningside')

test('Morningside terrain avoids buildings and leaves both avenues and the pond open', () => {
  const { index, position, tint, detail } = batch
  assert.equal(position.length, tint.length)
  assert.equal(position.length, detail.length)
  assert.ok(index.length / 3 < 36000)
  for (const i of index) assert.ok(i * 3 + 2 < position.length)
  for (let i = 0; i < position.length; i += 3) {
    const [x, y, z] = position.subarray(i, i + 3)
    assert.ok(Math.hypot(x - 3788, z + 9999) < 185 && y >= -2 && y < 32)
    assert.ok(base(x, z) < 1)
  }
  for (const [x, z] of [
    [3677.204, -10027.478],
    [3853.793, -9929.395],
    [3855.336, -10047.504],
    [3793.082, -9995.145],
  ])
    assert.equal(sample(x, z), base(x, z))
})

test('The lakeside landing has an open view toward the spillway', () => {
  const p = landing([], entry, sample)
  assert.equal(p.x, entry.x)
  assert.equal(p.z, entry.z)
  assert.ok(Math.abs(p.y - 1.96) < 0.01)
  const solid = indexSurface(batch.position, batch.index)
  for (let d = 1; d <= 30; d += 0.2) {
    const h = solid(p.x + d * Math.sin(p.yaw), p.z - d * Math.cos(p.yaw))
    assert.ok(h < p.y - d * Math.tan(p.pitch))
  }
  assert.ok(sample(3774.76, -10028.886) > 6)
})

function follow(p, turns) {
  let peak = -Infinity
  for (const [x, z] of turns) {
    const d = Math.hypot(x - p.x, z - p.z)
    p.yaw = Math.atan2(x - p.x, p.z - z)
    for (let j = 0; j < d; j++) stride(p, sample, 1, 0, Math.min(1, d - j))
    assert.ok(Math.hypot(p.x - x, p.z - z) < 0.02, `blocked toward ${x},${z}`)
    peak = Math.max(peak, p.y)
  }
  return peak
}

test('Climb the 114th Street stair, follow the ridge and descend the 113th Street stair to the pond', () => {
  const p = landing([], entry, sample)
  // Measured turns in the footways; walk the entire loop without teleporting.
  const loop = [
    [3810.844, -10018.681],
    [3814.923, -10024.995],
    [3822.119, -10034.038],
    [3824.012, -10042.596],
    [3818.086, -10060.758],
    [3814.443, -10063.468],
    [3806.759, -10072.082],
    [3775.996, -10099.693],
    [3759.22, -10119.535],
    [3747.488, -10106.032],
    [3746.129, -10097.407],
    [3744.346, -10055.273],
    [3736.627, -10025.929],
    [3729.869, -10010.466],
    [3716.224, -9991.049],
    [3721.227, -9988.728],
    [3732.134, -9984.271],
    [3749.297, -9980.572],
    [3757.865, -9974.784],
    [3766.996, -9963.421],
    [3771.892, -9953.494],
    [3777.788, -9955.253],
    [3789.599, -9956.128],
    [3792.57, -9960.655],
    [3797.892, -9973.943],
    [3801.223, -9979.528],
    [3808.118, -9987.823],
    [3805.863, -10006.006],
    [3807.28, -10011.853],
    [3809.203, -10015.932],
  ]
  const peak = follow(p, loop)
  assert.ok(peak > 10 && Math.abs(p.y - 1.96) < 0.01)
})

test('The western entrance climbs across the tile seam to the ridge', () => {
  const p = landing(
    [],
    { x: 3689.489, z: -10020.762, streetView: { entry: true, yaw: 0, pitch: 0 } },
    sample,
  )
  assert.ok(p)
  const walk = [
    [3696.388, -10017.738],
    [3705.84, -10001.392],
    [3711.775, -9993.748],
    [3716.224, -9991.049],
  ]
  follow(p, walk)
  assert.ok(p.y > 10)
})

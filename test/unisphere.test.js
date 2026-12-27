import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import test from 'node:test'
import assert from 'node:assert/strict'
import { streetCanopy, walkSurface } from '../src/blocks.js'
import { rad } from '../src/geo.js'
import { indexSurface } from '../src/surfaces.js'
import { buildTile } from '../src/tiles.js'
import { unisphere } from '../src/unisphere.js'
import { landing, stride } from '../src/walk.js'

const bytes = gunzipSync(readFileSync(new URL('../public/harbor/14-4831-6158.gz', import.meta.url)))
const tile = buildTile(bytes, 4831, 6158)
const ground = tile.map(({ position, index }) => indexSurface(position, index))
const batch = unisphere()
const base = (x, z) => ground.reduce((h, g) => g(x, z, h), -2)
const park = walkSurface('unisphere', batch)
const sample = (x, z) => park(x, z, base(x, z))
const distance = (x, z) => Math.hypot(x - 13400.8, z + 3611.9)
const point = (theta, r) => ({
  x: 13400.8 + r * Math.cos(theta * rad),
  z: -3611.9 + r * Math.sin(theta * rad),
})

test('Unisphere trunks block walkers without drawing duplicate caps', () => {
  const { trees, position, index } = batch
  const rendered = indexSurface(position, index)
  assert.equal(trees.length, 52)
  for (const { x, z } of trees) {
    assert.ok(Math.abs(sample(x, z) - 0.24) < 0.01)
    assert.ok(rendered(x, z) < 0.24 - 0.1)
  }
})

test('Unisphere fits the mapped clearing and neither caps nor replaces a neighboring building', () => {
  const { position, index, detail, tint } = batch
  assert.equal(position.length, detail.length)
  assert.equal(position.length, tint.length)
  assert.ok(index.length % 3 === 0 && index.length / 3 < 28000)
  assert.ok(detail.every(Number.isFinite))
  let height = 0
  for (let i = 0; i < position.length; i += 3) {
    const [x, y, z] = position.subarray(i, i + 3)
    assert.ok(distance(x, z) < 93.01 && y >= -2 && y < 44)
    assert.ok(base(x, z) <= 0)
    height = Math.max(height, y)
  }
  assert.ok(height > 42)
  for (let i = 0; i < index.length; i += 3) {
    const a = 3 * index[i],
      b = 3 * index[i + 1],
      c = 3 * index[i + 2]
    assert.ok(Math.max(a, b, c) + 2 < position.length)
    assert.equal(detail[a + 2], detail[b + 2])
    assert.equal(detail[a + 2], detail[c + 2])
    const [u, v, w] = position.subarray(b, b + 3).map((x, j) => x - position[a + j])
    const [p, q, r] = position.subarray(c, c + 3).map((x, j) => x - position[a + j])
    assert.ok(Math.hypot(v * r - w * q, w * p - u * r, u * q - v * p) > 1e-6)
  }
})

test('Approach on Avenue of Africa and stop on the dry side of the granite coping', () => {
  const entry = {
    x: 13475.4,
    z: -3575.515,
    streetView: { yaw: -64 * rad, pitch: -13 * rad, entry: true },
  }
  const p = landing([], entry, sample)
  assert.equal(p.x, entry.x)
  assert.equal(p.z, entry.z)
  for (let i = 0; i < 42; i++) stride(p, sample, 1, 0, 1)
  assert.ok(Math.abs(distance(p.x, p.z) - 47.55) < 0.1)
  const pool = point(26, 40)
  assert.ok(sample(pool.x, pool.z) > 0)
})

test('Eleven mapped approaches meet the pedestrian circuit', () => {
  // Endpoints on ways 56999750 / 57062290 and eastern court 2553465192.
  // The paired paths straddle their axes; several miss the center by >10 m.
  for (const [x, z, X, Z] of [
    [13427.46, -3517.59, 13412.17, -3555.03],
    [13375.49, -3706.58, 13390.71, -3669.02],
    [13430.53, -3705.28, 13418.17, -3667.24],
    [13478.83, -3671.2, 13440.31, -3654.36],
    [13497.02, -3630.5, 13458.78, -3613.55],
    [13449.54, -3526.88, 13434.19, -3564.47],
    [13488.81, -3568.8, 13452.9, -3586.4],
    [13486.67, -3650.13, 13453.79, -3635.49],
    [13323.69, -3551.42, 13362.69, -3568.18],
    [13352.25, -3697.03, 13367.86, -3659.64],
    [13303.54, -3599.91, 13342.95, -3616.1],
  ]) {
    const yaw = Math.atan2(X - x, z - Z)
    const p = landing([], { x, z, streetView: { yaw, pitch: 0, entry: true } }, sample)
    assert.ok(p)
    for (let d = Math.hypot(X - x, Z - z); d > 0; d -= 1) stride(p, sample, 1, 0, Math.min(d, 1))
    assert.ok(Math.hypot(p.x - X, p.z - Z) < 0.001)
  }
})

test('Walk the full inner circuit without crossing street trees or furniture', () => {
  const crowns = streetCanopy('4831,6158', tile[0].crowns)
  for (let i = 0; i < crowns.length; i += 4) assert.ok(distance(crowns[i], crowns[i + 2]) >= 93)
  const p = landing([], { ...point(0, 55), streetView: { yaw: 0, pitch: 0, entry: true } }, sample)
  for (let i = 1; i <= 360; i++) {
    const to = point(i, 55)
    p.yaw = Math.atan2(to.x - p.x, p.z - to.z)
    stride(p, sample, 1, 0, Math.hypot(to.x - p.x, to.z - p.z))
    assert.ok(Math.hypot(p.x - to.x, p.z - to.z) < 0.001)
    assert.ok(p.y > 0.94 && p.y < 0.97)
  }
})

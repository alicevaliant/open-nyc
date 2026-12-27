import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { bethesda } from '../src/bethesda.js'
import { terracePoint, bethesdaClearing } from '../src/bethesda-grade.js'
import { parkWalk } from '../src/park-walk.js'
import { readPark } from '../src/relief.js'
import { stride } from '../src/walk.js'

const survey = readPark(gunzipSync(readFileSync(new URL('../public/central-park.gz', import.meta.url))))
const batch = bethesda(survey.ground)
const sample = parkWalk(survey, [batch])
function floor(x, z, previous) {
  return sample(x, z, survey.ground(x, z), previous)
}

test('Bethesda has finite indexed masonry, separate walkable levels and no collapsed triangles', () => {
  const { position, detail, tint, index, walkIndex, topIndex } = batch
  assert.equal(position.length, tint.length)
  assert.equal(detail.length, tint.length)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length / 3 < 40000)
  for (const list of [index, walkIndex, topIndex]) {
    assert.ok(list instanceof Uint32Array && list.length > 0)
    assert.equal(list.length % 3, 0)
    assert.ok(list.every((i) => i * 3 < position.length))
  }
  for (let k = 0; k < index.length; k += 3) {
    const a = index[k] * 3,
      b = index[k + 1] * 3,
      c = index[k + 2] * 3
    const x = position[b] - position[a],
      y = position[b + 1] - position[a + 1],
      z = position[b + 2] - position[a + 2]
    const u = position[c] - position[a],
      v = position[c + 1] - position[a + 1],
      w = position[c + 2] - position[a + 2]
    assert.ok(Math.hypot(y * w - z * v, z * u - x * w, x * v - u * y) > 1e-5, `triangle ${k / 3}`)
  }
})

test('the seven fountain-side openings are clear, piers and arcaded walls are solid', () => {
  for (let i = -3; i <= 3; i++) {
    const h = floor(...terracePoint(3 * i, 52.1))
    assert.ok(Math.abs(h - 14.72) < 0.02)
    assert.ok(floor(...terracePoint(3 * i + 1.5, 52.1)) > h + 2)
  }
  for (const s of [-1, 1]) assert.ok(floor(...terracePoint(s * 4.85, 71)) > 18)
  assert.ok(survey.trees.filter(({ x, z }) => bethesdaClearing(x, z)).length <= 2)
})

test('both pedestrian camera footprints stand above relief on the lower deck', () => {
  for (const [x, z, h] of [
    [2772.415, -6659.513, 14.72],
    [2780.526, -6687.407, 14.68],
  ]) {
    for (const [u, v] of [
      [0, 0],
      [0.28, 0],
      [-0.28, 0],
      [0, 0.28],
      [0, -0.28],
    ]) {
      const y = floor(x + u, z + v)
      assert.ok(Math.abs(y - h) < 0.01)
      assert.ok(y > survey.ground(x + u, z + v))
    }
    assert.ok(!survey.trees.some((t) => Math.hypot(x - t.x, z - t.z) < 10))
  }
  assert.ok(Math.abs(floor(2772.415, -6659.513, 20) - 20.64) < 0.01)
})

test('walk the Mall stairs through the arcade, both grand stairs and the upper crossing in both directions', () => {
  function traverse(a, b, previous) {
    const [x, z] = terracePoint(...a),
      [u, v] = terracePoint(...b)
    const p = { x, z, y: floor(x, z, previous) + 1.68, yaw: Math.atan2(u - x, z - v) }
    for (let d = Math.hypot(x - u, z - v); d > 0.001; d -= 0.25)
      stride(p, (x, z) => floor(x, z, p.y - 1.68), 1, 0, Math.min(0.25, d))
    assert.ok(Math.hypot(p.x - u, p.z - v) < 0.06, `walk interrupted ${a} to ${b}`)
  }
  for (const [a, b] of [
    [
      [0, 23],
      [0, 110],
    ],
    [
      [-17, 34],
      [-17, 73],
    ],
    [
      [17, 34],
      [17, 73],
    ],
    [
      [-17, 61],
      [17, 61],
    ],
  ]) {
    traverse(a, b, a[1] > 50 ? 20 : 14)
    traverse(b, a, 20)
  }
})

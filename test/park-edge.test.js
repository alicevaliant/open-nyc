import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { parkEdge } from '../src/park-edge.js'
import { parkWalk } from '../src/park-walk.js'
import { parkIndex, parkPoint, readPark } from '../src/relief.js'
import { eye, stride } from '../src/walk.js'

const survey = readPark(gunzipSync(readFileSync(new URL('../public/central-park.gz', import.meta.url))))
const sectors = parkEdge(survey)
const walk = parkWalk(survey, sectors)
const floor = (x, z) => walk(x, z, survey.ground(x, z) || -0.9)

test('the two long park edges are separate, bounded draws with solid coping', () => {
  let triangles = 0
  for (const { position, index, walkIndex, detail, tint } of sectors) {
    assert.equal(position.length, detail.length)
    assert.equal(position.length, tint.length)
    assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
    assert.ok(index.length / 3 < 2000)
    triangles += index.length / 3
    for (const list of [index, walkIndex]) {
      assert.ok(list.length && list.length % 3 === 0)
      assert.ok(list.every((i) => i * 3 + 2 < position.length))
    }
    for (let i = 0; i < position.length; i += 3) {
      const x = position[i],
        z = position[i + 2]
      assert.ok(Math.hypot(x - position[0], z - position[2]) < 282)
      const cover = survey.surface[parkIndex(x, z)]
      assert.ok(cover > 0 && cover < 5, 'masonry off the planted verge')
    }
  }
  assert.ok(triangles < 45000)
})

// Survey metre coordinates on OpenFreeMap walks at the mask boundary.
function distanceLeft(from, to) {
  const { x, z } = parkPoint(...from),
    goal = parkPoint(...to)
  const p = { x, z, y: floor(x, z) + eye, yaw: Math.atan2(goal.x - x, z - goal.z) }
  const distance = Math.hypot(goal.x - x, goal.z - z)
  for (let d = 0; d < distance; d += 0.25) stride(p, floor, 1, 0, Math.min(0.25, distance - d))
  return Math.hypot(goal.x - p.x, goal.z - p.z)
}

test('open both ways at W 66th, W 77th, E 72nd and E 106th', () => {
  for (const [street, inside] of [
    [
      [12, 588],
      [27, 588.7],
    ],
    [
      [16, 1451.8],
      [24, 1450.6],
    ],
    [
      [859, 1025.5],
      [842, 1026.4],
    ],
    [
      [851.6, 3814.1],
      [844.9, 3814],
    ],
  ]) {
    assert.ok(distanceLeft(street, inside) < 0.01, `enter at ${street}`)
    assert.ok(distanceLeft(inside, street) < 0.01, `exit at ${inside}`)
  }
})

test('transverse roads keep a clear approach beyond the mapped centerline', () => {
  for (const [u, v] of [
    [22, 475],
    [22, 554],
    [20, 1776],
    [20, 2197],
    [18, 3005],
    [850, 471],
    [850, 550],
    [848, 1618],
    [848, 2105],
    [846, 3002],
  ]) {
    assert.equal(survey.surface[v * survey.width + u], 7)
    for (let offset = -5; offset <= 5; offset++) {
      const { x, z } = parkPoint(u, v + offset)
      assert.equal(walk(x, z, -Infinity), -Infinity)
    }
  }
})

test('low coping and taller gate piers stop walkers on both sides of the park', () => {
  for (const [u, v, height] of [
    [22, 250, 1.28],
    [846, 3370, 1.17],
    [20, 1446, 1.53],
    [848, 1021, 1.53],
  ]) {
    const { x, z } = parkPoint(u, v)
    assert.ok(Math.abs(floor(x, z) - survey.ground(x, z) - height) < 0.03)
    assert.ok(distanceLeft([u - 3, v], [u + 3, v]) > 3)
    assert.ok(distanceLeft([u + 3, v], [u - 3, v]) > 3)
  }
})

test('preserve the entire Met apron and cut new openings from the survey, not a fixed gate list', () => {
  for (let v = 1700; v < 2020; v++) {
    const { x, z } = parkPoint(848, v)
    assert.equal(walk(x, z, -Infinity), -Infinity)
  }
  const surface = Uint8Array.from(survey.surface)
  surface.fill(6, 250 * survey.width, 251 * survey.width)
  const revised = { ...survey, surface }
  const updated = parkWalk(revised, parkEdge(revised))
  for (const u of [22, 850])
    for (const v of [248, 250, 252]) {
      const { x, z } = parkPoint(u, v)
      assert.ok(Number.isFinite(walk(x, z, -Infinity)))
      assert.equal(updated(x, z, -Infinity), -Infinity)
    }
})

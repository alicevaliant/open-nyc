import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { curbRuns } from '../scripts/curbs.js'
import { project } from '../src/geo.js'

const clip = (points) =>
  curbRuns(
    points.map(([x, z]) => ({ x, z })),
    { x: 0, z: 0 },
    60.01,
  )

test('clip crossings even when both vertices are outside, without joining across a gap', () => {
  assert.deepEqual(
    clip([
      [-90, 0],
      [90, 0],
      [90, 90],
      [0, 90],
      [0, 55],
    ]),
    [
      [
        [-60, 0],
        [-20, 0],
        [20, 0],
        [60, 0],
      ],
      [
        [0, 60],
        [0, 55],
      ],
    ],
  )
  assert.deepEqual(
    clip([
      [-90, 60],
      [90, 60],
    ]),
    [],
  )
})

test('retain bends while simplifying straight runs and omitting degenerate segments', () => {
  assert.deepEqual(
    clip([
      [0, 0],
      [0, 0],
      [4, 0.01],
      [12, 0],
      [12, 4.003],
    ]),
    [
      [
        [0, 0],
        [12, 0],
        [12, 4],
      ],
    ],
  )
  assert.deepEqual(
    clip([
      [0, 0],
      [0.001, 0],
    ]),
    [],
  )
})

test('Village curb runs are in cell bounds and usable at street scale', () => {
  const runs = JSON.parse(readFileSync(new URL('../city/village/curbs.json', import.meta.url)))
  const center = project(-73.9972, 40.73082)
  let length = 0
  for (const run of runs) {
    assert.ok(run.length >= 2)
    for (const [i, [x, z]] of run.entries()) {
      assert.ok(Math.hypot(x - center.x, z - center.z) <= 380)
      assert.equal(Math.round(x * 100) / 100, x)
      assert.equal(Math.round(z * 100) / 100, z)
      if (!i) continue
      const [a, b] = run[i - 1]
      const distance = Math.hypot(x - a, z - b)
      assert.ok(distance > 0 && distance <= 50)
      length += distance
    }
  }
  assert.ok(length > 14000 && length < 16000)
})

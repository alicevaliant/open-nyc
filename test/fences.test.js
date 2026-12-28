import assert from 'node:assert/strict'
import test from 'node:test'
import { walkSurface } from '../src/blocks.js'
import { indexSurface } from '../src/surfaces.js'
import { squareGrounds, railings } from '../src/square-grounds.js'
import { dogRunFences, dogRuns } from '../src/dog-runs.js'
import { morningside } from '../src/morningside.js'
import { maria } from '../src/maria.js'
import { grover } from '../src/grover.js'
import { grange } from '../src/grange.js'
import { schurz } from '../src/schurz.js'
import { poe } from '../src/poe.js'
import { richmond } from '../src/richmond.js'
import { wonderville } from '../src/wonderville.js'

test('Washington Square: all panel caps and swinging gate leaves remain drawn, not walkable tops', () => {
  for (const [build, spans] of [
    [squareGrounds, railings()],
    [dogRuns, dogRunFences],
  ]) {
    const batch = build()
    const mesh = indexSurface(batch.position, batch.index)
    const walk = walkSurface(build.name, batch)
    assert.ok(spans.length)
    for (const [[x, z], [a, b]] of spans) {
      const u = (x + a) / 2,
        v = (z + b) / 2
      assert.ok(mesh(u, v) > -0.4)
      assert.ok(walk(u, v, -0.88) < -0.7)
    }
  }
})

test('Fences on flat and sloping ground retain the grade beneath each drawn rail or post', () => {
  for (const [build, points] of [
    [morningside, [[3838.18, -10040.63, -0.765]]],
    [maria, [[6818.885, 1124.835, -0.872]]],
    [grover, [[7845.529, 307.997, -0.84]]],
    [poe, [[9228.978, -16870.608, -0.83]]],
    [richmond, [[-11991.626, 15862.129, -0.99]]],
    [wonderville, [[6449.921, 2391.889, -0.68, -0.68]]], // patio sits on street paving
    [grange, [[4662.282, -11611.532, 6.775]]],
    [
      schurz,
      [
        [5109.445, -6916.057, 3.232], // grounds of Gracie Mansion
        [5066.047, -6706.641, -0.645], // dog run
      ],
    ],
  ]) {
    const batch = build()
    const mesh = indexSurface(batch.position, batch.index)
    const walk = walkSurface(build.name, batch)
    for (const [x, z, grade, base = -1] of points) {
      assert.ok(mesh(x, z) > grade + 0.8, build.name)
      assert.ok(Math.abs(walk(x, z, base) - grade) < 0.01, build.name)
    }
  }
})

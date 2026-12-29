import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { drawStudy } from '../src/study.js'
import museum from '../surveys/5157462.json' with { type: 'json' }

function sample(spec) {
  const batch = new Batch()
  drawStudy(batch, spec)
  const { position, index } = batch.pack()
  const a = spec.ring[0], b = spec.ring.at(-1)
  const dx = b[0] - a[0], dz = b[1] - a[1], span = Math.hypot(dx, dz)
  const points = []
  for (let i = 0; i < position.length; i += 3) {
    const x = position[i] - (a[0] * TILE) / 4096, z = position[i + 2] - (a[1] * TILE) / 4096
    points.push(new Vector3((dx * x + dz * z) / span, position[i + 1] + 1.54, 18.39 + (dz * x - dx * z) / span))
  }
  function hit(origin, direction) {
    const ray = new Ray(origin, direction), p = new Vector3()
    let nearest = Infinity
    for (let i = 0; i < index.length; i += 3) {
      const a = points[index[i]], b = points[index[i + 1]], c = points[index[i + 2]]
      if (ray.intersectTriangle(a, b, c, false, p)) nearest = Math.min(nearest, origin.distanceTo(p))
    }
    return ray.at(nearest, p)
  }
  const front = (x, y) => hit(new Vector3(x, y, -6), new Vector3(0, 0, 1)).z
  const top = (x, d) => hit(new Vector3(x, 30, d), new Vector3(0, -1, 0)).y
  return { front, top, points, index }
}

const { front, top, points, index } = sample(museum)

function close(value, target) {
  assert.ok(Math.abs(value - target) < 0.01, `${value} vs ${target}`)
}

test('lighthouse museum: six parapet levels in front of two roof pitches', () => {
  const stations = [0.65, 1.66, 2.86, 3.74, 4.71, 6.54]
  const heights = [6, 6.61, 7.21, 7.82, 9.94, 10.55]
  for (const [i, x] of stations.entries()) {
    close(top(x, 0.14), heights[i])
    close(top(13.08 - x, 0.14), heights[i])
  }
  for (const d of [3, 10, 18.29]) {
    close(top(2.86, d), 6.503)
    close(top(4.71, d), 9.066)
    close(top(6.54, d), 10.066)
  }
})

test('lighthouse museum: bowed canopy shelters a clear path through the iron fence', () => {
  close(top(6.54, -1.76), 4.32)
  close(top(8, -1.76), 3.972)
  close(front(6.08, 2), -0.031)
  close(front(8, 2), -3.852)
  close(front(6.08, 7.61), -0.043)
})

test('lighthouse museum: nothing leaves the site or collapses after packing', () => {
  for (const { x, y, z } of points) {
    assert.ok(x > 0.05 && x < 13.03 && y > -0.56 && y < 10.56 && z > -4.82 && z < 18.4)
  }
  for (let i = 0; i < index.length; i += 3) {
    const triangle = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(triangle.getArea() > 1e-5)
  }
})

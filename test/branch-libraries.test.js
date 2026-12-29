import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { drawStudy } from '../src/study.js'
import edenwald from '../surveys/2066596.json' with { type: 'json' }
import lic from '../surveys/4463561.json' with { type: 'json' }

function sample(spec) {
  const batch = new Batch()
  drawStudy(batch, spec)
  const { position, index } = batch.pack()
  const [a, b] = spec.ring
  const dx = b[0] - a[0], dz = b[1] - a[1], span = Math.hypot(dx, dz)
  const points = []
  for (let i = 0; i < position.length; i += 3) {
    const x = position[i] - (a[0] * TILE) / 4096, z = position[i + 2] - (a[1] * TILE) / 4096
    points.push(new Vector3((dx * x + dz * z) / span, position[i + 1] + 0.68, (dz * x - dx * z) / span))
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

function close(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 0.01, `${actual} vs ${expected}`)
}

test('Edenwald: the grille stands proud of both the sidelights and the recessed window', () => {
  const { front } = sample(edenwald)
  close(front(8.19, 1.31), -0.149)
  close(front(9.5, 0.87), 0.154)
  close(front(4.1, 1.31), 0.166)
  close(front(4.1, 0.87), 0.109)
})

test('Edenwald: three high patches above a single low roof', () => {
  const { top } = sample(edenwald)
  close(top(4.1, 7), 4.091)
  close(top(11.6, 14), 4.803)
  close(top(25, 21), 4.941)
  close(top(13.3, 2.8), 4.786)
})

test('Long Island City: the portal stands forward of the door and upper glass', () => {
  const { front } = sample(lic)
  close(front(10, 1.31), -0.632)
  close(front(15.5, 1.31), 1.174)
  close(front(15.5, 6.28), -0.178)
  close(front(28.72, 6.28), -1.653)
})

test('Long Island City: the tallest volume sits behind the parapet, not over the entrance', () => {
  const { top } = sample(lic)
  close(top(15.46, 3.5), 8.761)
  close(top(15.5, 13), 12.926)
  close(top(10, 11), 13.255)
  close(top(6, 13), 11.653)
})

test('library signs, panels and lettering survive packing inside the site envelopes', () => {
  for (const [spec, w, h, d] of [[edenwald, 28.72, 4.96, 24.13], [lic, 30.22, 13.29, 27.18]]) {
    const { points, index } = sample(spec)
    for (const { x, y, z } of points) {
      assert.ok(x > -0.41 && x < w && y > -0.78 && y < h && z > -1.78 && z < d)
    }
    for (let i = 0; i < index.length; i += 3) {
      const triangle = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
      assert.ok(triangle.getArea() > 1e-5)
    }
  }
})

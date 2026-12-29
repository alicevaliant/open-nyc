import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1034114.js'
import spec from '../surveys/1034114.json' with { type: 'json' }

const m = new Batch()
draw(m, spec)
const { position, detail, index } = m.pack(), vertices = []
const [ax, az] = spec.ring[0], [bx, bz] = spec.ring[1]
const span = Math.hypot(bx - ax, bz - az), u = (bx - ax) / span, v = (bz - az) / span
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - (ax * TILE) / 4096, z = position[i + 2] - (az * TILE) / 4096
  vertices.push(new Vector3(u * x + v * z, position[i + 1] + 0.68, v * x - u * z))
}

function probe(origin, dir) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...dir)), p = new Vector3()
  let nearest = Infinity, result
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(vertices[a], vertices[b], vertices[c], false, p)) continue
    const d = p.distanceTo(ray.origin)
    if (d < nearest) {
      nearest = d
      result = { h: p.y, depth: p.z, kind: detail[a * 3 + 2] }
    }
  }
  return result
}
const top = (x, d) => probe([x, 42, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.003, `${a} should be near ${b}`)

// Normal rays to each of the three slightly different frontage directions.
function windowProbe(i, x, h) {
  const [X, D, u, v] = [[0, 0, 1, 0], [15.55008, -0.33682, 0.995979, -0.089585],
    [30.81947, -2.07709, 0.983175, -0.182666]][i]
  const p = probe([X + x * u + 3 * v, h, D + x * v - 3 * u], [-v, 0, u])
  return { kind: p.kind, depth: (p.depth - D - x * v) / u }
}

test('Terrace Court: four axes in each brick wing and an off-center entrance below', () => {
  for (const [i, span] of [[0, 10.947], [1, 10.653], [2, 10.449]]) {
    for (const x of [0.16, 0.355, 0.642, 0.84]) {
      for (const h of [2.34, 5.61, 9, 12.2, 15.7, 18.95, 22.12, 25.4, 28.51]) {
        if (i === 1 && h < 7 && x > 0.5) continue
        const p = windowProbe(i, x * span, h)
        assert.equal(p.kind, 9.375)
        near(p.depth, 0.165)
      }
    }
  }
  near(windowProbe(1, 7.12, 1.9).depth, 0.203)
  near(windowProbe(1, 7.92, 5.31).depth, 0.292)
  near(windowProbe(1, 7.53, 0.1).depth, -0.97)
})

test('Riverside: open court voids behind low screens and two distinct roof clusters', () => {
  for (const [x, d] of [[5, 4], [22, 4], [36, 5], [16, 23]]) near(top(x, d).h, 30.45)
  near(top(24.29, 16.62).h, 36.79)
  near(top(23, 18.6).h, 33.82)
  near(top(20.48, 7.52).h, 39.02)
  near(top(13.23, -0.16).h, 7.67)
  near(top(28.5, -1.66).h, 7.67)
  for (const [x, d] of [[14, 4], [18, 11], [30, 4], [34, 8]]) assert.equal(top(x, d), undefined)
})

test('measured roofs stay within mesh budget and have no zero area faces', () => {
  assert.ok(index.length / 3 < 12000)
  for (let i = 0; i < index.length; i += 3) {
    const t = new Triangle(vertices[index[i]], vertices[index[i + 1]], vertices[index[i + 2]])
    assert.ok(t.getArea() > 1e-9, `degenerate triangle ${i / 3}`)
  }
})

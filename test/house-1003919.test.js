import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1003919.json' with { type: 'json' }

const url = new URL('../public/harbor/14-4824-6159.gz', import.meta.url)
const { building } = decode(gunzipSync(readFileSync(url)))
const feature = [...features(building)].find((f) => f.id === spec.feature)
const study = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry()
const matches = rings.map((ring) => study(feature, [ring], 1003919)).filter(Boolean)
assert.equal(matches.length, 1)
const m = new Batch()
matches[0](m)
const { position, index, detail } = m.pack()

assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
assert.ok(index.length > 0 && index.length <= 3 * 12000)
const [a, b] = spec.ring, u = b[0] - a[0], v = b[1] - a[1]
const points = [], span = Math.hypot(u, v)
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
  points.push(new Vector3((u * x + v * z) / span, position[i + 1] + 0.68, (v * x - u * z) / span))
}

function hit(origin, direction) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...direction))
  const p = new Vector3()
  let distance = Infinity, result
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, p)) continue
    if (ray.origin.distanceTo(p) < distance) {
      distance = ray.origin.distanceTo(p)
      result = { d: p.z, y: p.y, kind: detail[a * 3 + 2] }
    }
  }
  return result
}
const front = (x, h) => hit([x, h, -1], [0, 0, 1])
const top = (x, d) => hit([x, 60, d], [0, -1, 0])
const close = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} != ${b}`)

test('97 Bowery: eight recessed lights, four blind panels and four superimposed arcades', () => {
  const c = span * TILE / 8192
  for (const spring of [7.99, 11.79, 15.45, 18.83]) {
    for (const x of [c - 2.08, c]) {
      const glass = front(x, spring + 0.12)
      assert.equal(glass.kind, 9.375)
      close(glass.d, 0.236)
    }
    const blind = front(c + 2.08, spring + 0.12)
    assert.equal(blind.kind, 0)
    close(blind.d, 0.236)
    close(front(c + 0.115, spring + 0.74).d, -0.251)
    close(front(c - 1.04, spring + 0.02).d, -0.285)
  }
  close(front(c + 0.4, 1.8).d, 0.292)
  close(front(c + 1.6, 1.8).d, 0.114)
  close(top(c, -0.52).y, 23.526)
})

test('the high front block stands above a sloping roof that steps down at the back', () => {
  for (const [d, height] of [[2, 25.72], [6, 21.74], [15.366, 20.889], [25, 21.492], [28, 8.08]]) {
    const surface = top(4, d)
    close(surface.y, height)
    assert.equal(surface.kind, 5)
  }
})

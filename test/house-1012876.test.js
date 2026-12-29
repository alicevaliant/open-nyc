import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1012876.json' with { type: 'json' }

const url = new URL('../public/harbor/14-4824-6157.gz', import.meta.url)
const { building } = decode(gunzipSync(readFileSync(url)))
const feature = [...features(building)].find((f) => f.id === spec.feature)
const study = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry()
const matches = rings.map((ring) => study(feature, [ring], 1012876)).filter(Boolean)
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

test('446 West 36th: three recessed arch heads with higher central key and projecting beam', () => {
  for (const x of [1.33, 3.74, 6.18]) {
    for (const h of [6.04, 8.24, 9.31]) {
      const p = front(x, h)
      close(p.d, 0.18)
      assert.equal(p.kind, 9.375)
    }
    close(front(x, x === 3.74 ? 10.17 : 9.78).d, -0.162)
    close(front(x, 7.275).d, -0.271)
  }
  close(front(3.74, 9.74).d, 0.18)
  close(front(2.64, 1.64).d, 0.088)
  close(front(1.42, 1.64).d, -0.023)
  close(top(3.635, 0.1).y, 15.03)
})

test('the shallow central valley and two raised patches are distinct from the gable', () => {
  for (const [d, h] of [[2, 11.21], [14.686, 10.62], [27, 11.068]]) {
    const surface = top(5, d)
    close(surface.y, h)
    assert.equal(surface.kind, 5)
  }
  close(top(3, 10).y, 11.49)
  close(top(2, 20).y, 12.85)
})

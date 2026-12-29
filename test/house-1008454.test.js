import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1008454.json' with { type: 'json' }

const url = new URL('../public/harbor/14-4824-6159.gz', import.meta.url)
const { building } = decode(gunzipSync(readFileSync(url)))
const feature = [...features(building)].find((f) => f.id === spec.feature)
const study = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry()
const matches = rings.map((ring) => study(feature, [ring], 1008454)).filter(Boolean)
assert.equal(matches.length, 1)
const m = new Batch()
matches[0](m)
const { position, index, detail } = m.pack()

// Convert the packed world mesh to metres along the street and into the lot.
const [[x0, z0], [x1, z1]] = spec.ring
const dx = x1 - x0, dz = z1 - z0, span = Math.hypot(dx, dz)
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - x0 * TILE / 4096, z = position[i + 2] - z0 * TILE / 4096
  points.push(new Vector3((dx * x + dz * z) / span, position[i + 1] + 0.68,
    (dz * x - dx * z) / span))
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
const front = (x, h) => hit([x, h, -5], [0, 0, 1])
const top = (x, d) => hit([x, 80, d], [0, -1, 0])
const close = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} != ${b}`)

test('Bleecker: falling roof and separated upper groups follow the narrowed plan', () => {
  for (const [x, d, h] of [[7, 6, 49.285], [16, 22, 48.818], [2, 5, 53.07],
    [2, 9, 53.99], [22, 8, 52.88], [12, 21, 51.98], [12, 27, 53.86], [19, 27, 58.01]]) {
    const roof = top(x, d)
    close(roof.y, h)
    assert.equal(roof.kind, 5)
  }
  assert.equal(top(23, 19), undefined)
  assert.equal(top(1, 20), undefined)
})

test('65 Bleecker: recessed door pair, side lights, transom, flanking ribs and raised hood', () => {
  const x = 2.68
  for (const s of [-1, 1]) {
    for (const dx of [0.39, 0.99]) {
      const pane = front(x + dx*s, 1.6)
      close(pane.d, dx < 0.5 ? 1.068 : 1.066)
      assert.equal(pane.kind, 9.25)
    }
    close(front(x + s*1.92, 1.6).d, -0.245)
  }
  close(front(x, 2.5).d, 1.075)
  close(front(x, 4.35).d, -0.55)
  close(front(x, 6.345).d, -0.36)
})

test('packed study stays finite, nondegenerate and within its triangle budget', () => {
  assert.ok(index.length <= 3 * 12000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const triangle = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(triangle.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})

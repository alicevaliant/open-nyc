import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1016304.json' with { type: 'json' }

const url = new URL('../public/harbor/14-4824-6158.gz', import.meta.url)
const { building } = decode(gunzipSync(readFileSync(url)))
const feature = [...features(building)].find((f) => f.id === spec.feature)
const study = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry()
const matches = rings.map((ring) => study(feature, [ring], 1016304)).filter(Boolean)
assert.equal(matches.length, 1)
const m = new Batch()
matches[0](m)
const { position, index, detail } = m.pack()

// Convert the packed world mesh to metres along the street and into the lot.
const [[a, b], [c, d]] = spec.ring
const points = [], u = c - a, v = d - b, span = Math.hypot(u, v)
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a * TILE / 4096, z = position[i + 2] - b * TILE / 4096
  points.push(new Vector3((u * x + v * z) / span, position[i + 1] + 0.68,
    (v * x - u * z) / span))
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
const top = (x, d) => hit([x, 120, d], [0, -1, 0])
const close = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} != ${b}`)

test('East 23rd: three stacks each have 27 projecting slabs, not on the first register', () => {
  for (const x of [4.93, 19.05, 33.17]) {
    close(front(x, 6.915).d, 0)
    for (let i = 0; i < 27; i++) {
      const y = 9.65 + 2.735 * i
      close(front(x, y - 0.08).d, -1.41)
      close(front(x, y + 1).d, -1.39)
      const light = front(x, y + 0.59)
      close(light.d, -0.04)
      assert.equal(light.kind, 9.375)
    }
    for (const i of [1, 2, 3]) {
      const center = x + i * 3.53
      close(front(center, 10.9).d, -0.04)
      close(front(center + 1.55, 10.9).d, -0.31)
      close(front(center, 3.1).d, -0.026)
    }
  }
})

test('outer roof matches measured strip; notch is not filled or capped by a tower', () => {
  close(top(18.2, 2).y, 84.065)
  close(top(25.8, 39).y, 84.065)
  assert.equal(top(5, 30), undefined)
  assert.equal(top(43, 39), undefined)
  for (const p of points) assert.ok(p.y <= 84.196 && p.z >= -1.541)
})

test('packed faces stay finite and nondegenerate; only one map part is replaced', () => {
  assert.ok(index.length / 3 < 12000)
  for (let i = 0; i < index.length; i += 3) {
    const triangle = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(triangle.getArea() > 1e-9, `triangle ${i / 3}`)
  }
  for (const f of features(building)) {
    if (f.id === spec.feature) continue
    for (const ring of f.loadGeometry()) assert.equal(study(f, [ring], spec.bin), undefined)
  }
})

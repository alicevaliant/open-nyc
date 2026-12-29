import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1015177.json' with { type: 'json' }

const url = new URL('../public/harbor/14-4824-6157.gz', import.meta.url)
const { building } = decode(gunzipSync(readFileSync(url)))
const feature = [...features(building)].find((f) => f.id === spec.feature)
const study = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry()
const matches = rings.map((ring) => study(feature, [ring], 1015177)).filter(Boolean)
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

test('West 31st: portico projects from the door; stepped tower above the mosaic', () => {
  close(front(3.54, 4.3).d, -1.21)
  close(front(5.19, 4.4).d, -0.08)
  close(front(6.18, 10).d, -0.13)
  for (const h of [19.6, 23.65, 27.1]) close(front(5.67, h - 0.09).d, -0.43)
  close(top(4.33, -2.5).y, 1.08)
  close(top(5.13, 2.56).y, 42.47)
})

test('the ridge slopes across the nave, with lower service roofs on both sides', () => {
  for (const d of [11, 26, 33]) {
    const x = 5.1 + d * 0.02
    close(top(x, d).y, 17.32)
    for (const dx of [-8, 8]) close(top(x + dx, d).y, 17.32 - 0.593 * 8)
  }
  close(top(-7, 26).y, 8.33)
  close(top(22, 36).y, 8.49)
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

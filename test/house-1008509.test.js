import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1008509.json' with { type: 'json' }

const url = new URL('../public/harbor/14-4824-6159.gz', import.meta.url)
const { building } = decode(gunzipSync(readFileSync(url)))
const feature = [...features(building)].find((f) => f.id === spec.feature)
const study = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry()
const matches = rings.map((ring) => study(feature, [ring], 1008509)).filter(Boolean)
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
      result = { x: p.x, d: p.z, y: p.y, kind: detail[a * 3 + 2] }
    }
  }
  return result
}
const front = (x, h) => hit([x, h, -5], [0, 0, 1])
const top = (x, d) => hit([x, 60, d], [0, -1, 0])
const close = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} != ${b}`)

test('Lafayette: arcaded base, triplets, shared arches and bracketed upper courses', () => {
  for (const x of [3.13,8.37,13.6,18.84]) {
    close(front(x+0.42, 1.8).d, 0.49)
    close(front(x+0.29, 5.97).d, 0.31)
    close(front(x, 13.59).d, 0.48)
    close(front(x, 14.6).kind, 9.375)
    close(front(x-0.88, 17.7).d, 0.24)
    close(front(x+1.31, 22.9).d, 0.24)
  }
  for (const x of [10.98, 16.22]) {
    for (const y of [0.42, 1.43, 2.94, 3.34]) close(front(x,y).d, -0.074)
  }
  close(front(2.65, 25.5).d, -0.55)
  close(front(23.4, 1.3).d, 0.61)
})

test('Great Jones: five shared arches, central escape, hip and measured roof behind', () => {
  const fromSide = (d,y) => hit([-5,y,d], [1,0,0])
  for (const d of [2.96,7.83,12.67,17.47,22.27]) assert.equal(fromSide(d,13.24).kind, 9.375)
  close(top(6,11).y, 24.171)
  close(top(18,5).y, 23.775)
  close(top(20,12).y, 27.77)
  close(top(23,4).y, 26.77)
  assert.ok(top(3.83,27.24).y > 32.7)
  assert.ok(fromSide(13.22, 16.8).x < -1.1)
  assert.equal(top(24,22), undefined)
})

test('packed study stays finite, nondegenerate and within its triangle budget', () => {
  assert.ok(index.length <= 3 * 12000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const triangle = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(triangle.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1034085.json' with { type: 'json' }

const url = new URL('../public/harbor/14-4825-6155.gz', import.meta.url)
const { building } = decode(gunzipSync(readFileSync(url)))
const feature = [...features(building)].find((f) => f.id === spec.feature)
const study = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry()
const matches = rings.map((ring) => study(feature, [ring], 1034085)).filter(Boolean)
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

test('West End Avenue: separate aisle lights, great light, three entries and high lancet', () => {
  for (const x of [1.2, 2.46, 3.73, 5]) close(front(x, 6.28).d, 0.24)
  for (const x of [9.33, 10.89, 13.71, 15.66]) {
    const glass = front(x, 7.04)
    close(glass.d, 0.48)
    assert.equal(glass.kind, 9.375)
  }
  for (const x of [9.41, 12.37, 15.42]) close(front(x, 1.71).d, 0.53)
  close(front(12.8, 2.88).d, -4.71)
  close(front(21.36, 18.52).d, 0.76)
  const louver = hit([12, 18.52, 2.78], [1,0,0])
  close(louver.x, 19.51)
  close(front(23.99, 6.1).d, -0.42)
})

test('broken pitches, transverse roof, crossing and stepped tower', () => {
  close(top(3.235, 10).y, 10.025)
  close(top(9.34, 8).y, 14.425)
  close(top(15.135, 8).y, 14.37)
  close(top(3, 19.67).y, 15.62)
  close(top(13.4, 32.4).y, 12.66)
  close(top(8, 35.4).y, 10.17)
  close(top(-2, 33).y, 14.24)
  close(top(21, 2.6).y, 25.06)
  assert.ok(top(12.2, 19.65).y > 21.15)
  assert.ok(top(23.95, 5.28).y > 28.4)
  assert.equal(top(0.5, 25.8), undefined)
})

test('packed study stays finite, nondegenerate and within its triangle budget', () => {
  assert.ok(index.length <= 3 * 12000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const triangle = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(triangle.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})

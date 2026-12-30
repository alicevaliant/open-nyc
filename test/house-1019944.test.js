import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'

const tile = decode(gunzipSync(readFileSync(new URL('../public/harbor/14-4825-6158.gz', import.meta.url))))
const part = [...features(tile.building)].find(f => f.id === 2478642150)
const select = studiesFor('4825,6158'), rings = part.loadGeometry().filter(r => r[0].x === 441 && r[0].y === 1117)
const mesh = new Batch()
select(part, rings, 1019944)(mesh)
const { index, position, detail } = mesh.pack()
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - 4559 * TILE / 4096, z = position[i + 2] + 7115 * TILE / 4096
  points.push(new Vector3((-11*x - 6*z) / Math.sqrt(157), position[i+1] + 0.68, (11*z - 6*x) / Math.sqrt(157)))
}
const faces = []
for (let i = 0; i < index.length; i += 3) {
  faces.push(new Triangle(points[index[i]], points[index[i+1]], points[index[i+2]]))
}
function hit(origin, direction) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...direction))
  let distance = Infinity, nearest
  for (const t of faces) {
    const p = ray.intersectTriangle(t.a, t.b, t.c, false, new Vector3())
    if (p && p.distanceTo(ray.origin) < distance) {
      distance = p.distanceTo(ray.origin)
      nearest = p
    }
  }
  return nearest
}
const top = (x, z) => hit([x, 30, z], [0, -1, 0])
const near = (a,b) => assert.ok(Math.abs(a-b) < 0.002, `${a} vs ${b}`)

test('206 East 30th: distinct from 208 and within mesh budget', () => {
  assert.equal(select(part, rings, 1019943), undefined)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(faces.length <= 12000 && faces.every(t => t.getArea() > 1e-9))
})

test('recessed east lights and projecting fire escape, no mirrored west light', () => {
  const front = (x, y) => hit([x, y, -2], [0, 0, 1]).z
  for (const h of [3.4, 7.4, 10.1]) near(front(0.97, h), 0.16)
  near(front(4, 3.4), 0)
  for (const h of [5.97, 8.94]) near(front(1.1, h), -1.01)
})

test('offset pitched roof and stepped back', () => {
  near(top(2, 0.6).y, 13.07)
  near(top(3.448, 8).y, 16.6338)
  near(top(2.448, 8).y, 15.8738)
  near(top(2, 15.8).y, 12.13)
  near(top(2, 18).y, 9.93)
  assert.equal(top(2, 21), undefined)
})

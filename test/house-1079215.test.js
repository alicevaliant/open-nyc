import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { classifyRings } from '@mapbox/vector-tile'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1079215.json' with { type: 'json' }

function part(tile, id) {
  const file = new URL(`../public/harbor/14-${tile.join('-')}.gz`, import.meta.url)
  const layer = decode(gunzipSync(readFileSync(file))).building
  const feature = [...features(layer)].find(f => f.id === id)
  const match = studiesFor(tile.join(','))
  const matches = []
  for (const rings of classifyRings(feature.loadGeometry())) {
    assert.equal(match(feature, rings, 0), undefined)
    const draw = match(feature, rings, spec.bin)
    if (draw) matches.push(draw)
  }
  assert.equal(matches.length, 1)
  return matches[0]
}

const batch = new Batch()
part(spec.tile, spec.feature)(batch)
const { position, detail, index } = batch.pack()
const [a, b] = spec.ring
const yaw = Math.atan2(b[1] - a[1], b[0] - a[0])
const points = []
for (let i = 0; i < position.length; i += 3) {
  const p = new Vector3(position[i] - a[0] * TILE / 4096, position[i + 1] + 0.68, position[i + 2] - a[1] * TILE / 4096)
  points.push(p.applyAxisAngle(new Vector3(0, 1, 0), yaw))
}
const tris = []
for (let i = 0; i < index.length; i += 3) {
  tris.push(new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]]))
}

function cast(origin, direction) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...direction)), p = new Vector3()
  let hit
  tris.forEach(({ a, b, c }, i) => {
    if (!ray.intersectTriangle(a, b, c, false, p)) return
    const dist = p.distanceTo(ray.origin)
    if (!hit || dist < hit.dist) hit = { dist, p: p.clone(), kind: detail[index[i * 3] * 3 + 2] }
  })
  assert.ok(hit)
  return hit
}
const top = (x, d) => cast([x, 55, -d], [0, -1, 0]).p.y
const front = (x, y) => cast([x, y, 4], [0, 0, -1])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.003, `${a} vs ${b}`)

test('1079215: exact dispatched part stays within mesh budget', () => {
  assert.ok(tris.length < 12000)
  assert.ok(tris.every(t => t.getArea() > 1e-9))
})

test('Broadway: clip is empty, measured hips flank the deck and the well is recessed', () => {
  const clip = new Batch()
  part([4823, 6160], 2780422580)(clip)
  assert.equal(clip.pack().index.length, 0)
  near(top(12, 8), 31.85)
  near(top(22, 31), 11.25)
  near(top(22, 18), 36)
  assert.ok(top(3, 1) < 28.4 && top(3, 4) > 29.4)
  assert.ok(top(41, 2) < 29.1)
})

test('Reade corner: check independent third-story marks through the Broadway transform', () => {
  // Fitted to fourth and fifth tiers, the eave, grade and courses, not these lights.
  for (const [i, u, v] of [[0, 464, 345], [1, 515, 357], [2, 562, 368], [3, 625, 382]]) {
    const { p, kind } = front(spec.fit.broadway[i] + 0.1, 13.31)
    near(p.z, -0.24)
    near(kind, 9.375)
    const x = p.x - 0.1, y = p.y + 0.09
    const w = 0.018815 * x + 0.007036 * y + 1
    const px = (32.2838 * x + 2.86385 * y + 423.57) / w
    const py = (11.9885 * x - 25.9487 * y + 718.51) / w
    assert.ok(Math.hypot(px - u, py - v) < 6, `${px},${py}`)
  }
  near(front(2, 14.97).p.z, 0.38)
  near(cast([-3, 13.31, -2.1], [1, 0, 0]).kind, 9.375)
})

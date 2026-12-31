import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../../../src/tiles.js'
import { TILE } from '../../../src/geo.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/5082852.json' with { type: 'json' }

const tile = gunzipSync(readFileSync(new URL('../../../public/harbor/14-4815-6171.gz', import.meta.url)))
const feature = [...features(decode(tile).building)].find(f => f.id === spec.feature)
const lookup = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry().filter(r => lookup(feature, [r], spec.bin))
assert.equal(rings.length, 1)
const mesh = new Batch()
lookup(feature, rings, spec.bin)(mesh)
const { position, detail, index } = mesh.pack()
const points = []
// Undo the rotation into city space. The third coordinate here is depth inland.
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - (-36114 * TILE) / 4096, z = position[i + 2] - (48825 * TILE) / 4096
  const u = 0.9917778666, v = -0.1279713376
  points.push(new Vector3(u*x+v*z, position[i + 1] + 1.78, v*x-u*z))
}

test('Seguine Mansion: packed drawing is finite and requires the correct polygon and BIN', () => {
  assert.equal(feature.properties.render_height, 12)
  assert.equal(lookup(feature, rings, 0), undefined)
  assert.equal(lookup(feature, [[...rings[0]].reverse()], spec.bin), undefined)
  assert.ok(index.length > 0 && index.length < 7500 * 3)
  for (let i = 0; i < index.length; i += 3) {
    const t = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(Number.isFinite(t.getArea()) && t.getArea() > 1e-9)
  }
})

function hit(x, y, d, dx, dy, dd) {
  const ray = new Ray(new Vector3(x, y, d), new Vector3(dx, dy, dd)),
    p = new Vector3()
  let nearest = Infinity,
    found
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i],
      b = index[i + 1],
      c = index[i + 2]
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, p)) continue
    const distance = p.distanceTo(ray.origin)
    if (distance >= nearest) continue
    nearest = distance
    found = { x: p.x, y: p.y, d: p.z, kind: detail[3 * a + 2], distance }
  }
  return found
}
function near(value, expected, margin = 0.004) {
  assert.ok(Math.abs(value - expected) < margin, `${value} vs ${expected}`)
}
const top = (x, d) => hit(x, 16, d, 0, -1, 0)

test('six separate piers, recessed sashes on both floors and a divided fanlight', () => {
  const front = (x, y) => hit(x, y, -2, 0, 0, 1)
  for (const x of [.29, 2.89, 5.54, 8.4, 11.05, 13.65]) near(front(x, 2.3).d, -.054)
  for (const x of [1.69, 3.86, 10.1, 12.25]) for (const y of [2.06, 5.28]) {
    const p = front(x, y)
    near(p.d, 2.93)
    assert.equal(p.kind, 9.375)
  }
  near(front(7, 2).d, 2.84)
  assert.equal(front(7.1, 9.3).kind, 9.375)
  near(front(7, .098).d, -1.64)
})

test('fanlight glass sits behind a returned segmental opening, two curved bars and five principal rays', () => {
  const front = (x, y) => hit(x, y, -2, 0, 0, 1)
  near(front(8.1, 9.1).d, -.07) // solid spandrel on the low shoulder
  near(front(7.1, 9.3).d, .12)
  near(hit(7.1, 9.3, .02, 0, 1, 0).y, 9.47, .01) // up inside the reveal
  for (const y of [8.93, 9.2]) near(front(7.1, y).d, .09)
  for (const x of [6.31, 6.73, 6.96, 7.19, 7.61]) near(front(x, 8.89).d, -.005)
})

test('narrow pier recesses and stepped lower entrance with three-light sidelights', () => {
  for (const x of [.29, 2.89, 5.54, 8.4, 11.05, 13.65]) {
    near(hit(x + .07, 2.3, -2, 0, 0, 1).d, -.054)
    near(hit(x + .14, 2.3, -2, 0, 0, 1).d, -.085)
  }
  const entry = (x, y) => hit(x, y, 2, 0, 0, 1)
  for (const y of [1.2, 1.88, 2.56]) {
    near(entry(6.61, y).d, 2.805)
    near(entry(7.03, y).d, 2.84)
  }
  for (const x of [6.2, 7.86]) {
    for (const y of [1.8, 2.3, 2.75]) assert.equal(entry(x, y).kind, 9.375)
    for (const y of [2.065, 2.525]) near(entry(x, y).d, 2.873)
  }
  near(entry(7.03, 3.23).d, 2.845)
})

test('gable rises between four brick stacks; west wing changes pitch and leaves a notch', () => {
  for (const [x, d, y] of [[6.96, 3, 11.31], [2, 4, 9.24], [11, 11, 9.63], [-2, 11.38, 4.9], [-2, 15, 2.95]]) {
    const p = top(x, d)
    near(p.y, y, .02)
    assert.equal(p.kind, 5)
  }
  for (const d of [6.35, 12.54]) {
    near(top(.59, d).y, 11.57)
    near(top(13.4, d).y, 12.3)
  }
  assert.equal(top(-2, 7), undefined)
})

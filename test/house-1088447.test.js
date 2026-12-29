import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1088447.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const pick = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry().filter(ring => pick(feature, [ring], spec.bin))
const mesh = new Batch()
pick(feature, rings, spec.bin)(mesh)
const { position, detail, index } = mesh.pack()
const [a, b] = spec.ring, dx = b[0] - a[0], dz = b[1] - a[1], span = Math.hypot(dx, dz)
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
  points.push(new Vector3((dx * x + dz * z) / span, position[i + 1] + 0.68, (dx * z - dz * x) / span))
}

test('721 Broadway: exact building selection and sound packed mesh', () => {
  assert.equal(rings.length, 1)
  assert.equal(pick(feature, rings, spec.bin + 1), undefined)
  const changed = rings[0].map(({ x, y }) => ({ x, y }))
  changed[2].x++
  assert.equal(pick(feature, [changed], spec.bin), undefined)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 36000)
  for (let i = 0; i < index.length; i += 3) {
    const t = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(t.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})

function hit(x, y, z, down = false) {
  const ray = new Ray(new Vector3(x, y, z), down ? new Vector3(0, -1, 0) : new Vector3(0, 0, -1))
  const p = new Vector3()
  let nearest
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, p)) continue
    const distance = ray.origin.distanceTo(p)
    if (!nearest || distance < nearest.distance) nearest = { y: p.y, z: p.z, kind: detail[3 * a + 2], distance }
  }
  return nearest
}

const top = (x, depth) => hit(x, 90, -depth, true)?.y
function near(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 0.005, `${actual} vs ${expected}`)
}

test('721 Broadway: high block set back over the lower Broadway deck; notch stays open', () => {
  near(top(5, 6), 50.95)
  near(top(14, 6), 55.11)
  near(top(20, 24), 57.28)
  near(top(13, 32), 58.88)
  near(top(9, 52), 60.9)
  assert.equal(top(2, 37), undefined)
})

test('721 Broadway: two dark hoods left of the higher entrance, deep arch and modeled globe', () => {
  for (const x of [3.6, 8.55]) {
    near(hit(x, 5.31, 3).z, 1.21)
    assert.equal(hit(x, 2, 3).kind, 9.375)
  }
  assert.equal(hit(8.925, 2, 3).kind, 0)
  near(hit(15.48, 5.89, 3).z, 1.54)
  near(hit(15.48, 2, 3).z, 0.026)
  for (const x of [14.03, 16.91]) assert.ok(hit(x, 2, 3).z > 1.24)
  near(hit(12.6, 7.24, 3).z, 1.09)
})

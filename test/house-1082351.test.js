import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1082351.json' with { type: 'json' }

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
  points.push(new Vector3((dx * x + dz * z) / span, position[i + 1] + 0.9, (dx * z - dz * x) / span))
}

test('Barnard Hall: exact building selection and sound packed mesh', () => {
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

test('Barnard Hall: the campus wing, main roof, plant and low extension have distinct levels', () => {
  near(top(20, 6), 21.02)
  near(top(20, 27), 22.76)
  near(top(28, 17), 26.58)
  near(top(48, 32), 10.45)
  assert.equal(top(48, 21), undefined)
})

test('Barnard Hall: relief distinguishes shafts, overhang, pediments and the paired dark lights', () => {
  near(top(24, -2.5), 16.87)
  for (const x of [16.77, 21.25, 25.73, 30.21]) {
    const shaft = hit(x, 7, 4)
    assert.ok(shaft.z > 2 && shaft.z < 2.2)
  }
  for (const x of [18.94, 23.4, 27.86]) {
    assert.ok(hit(x, 12, 4).z > 0.05)
    assert.equal(hit(x + 0.39, 12, 4).kind, 9.375)
    near(hit(x, 10.55, 4).z, 0.32)
  }
})

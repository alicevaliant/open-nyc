import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import { TILE } from '../src/geo.js'
import spec from '../surveys/1001230.json' with { type: 'json' }

const layers = decode(gunzipSync(readFileSync(new URL('../public/harbor/14-4823-6160.gz', import.meta.url))))
const choose = studiesFor('4823,6160')
const parts = [...features(layers.building)]
const base = parts.find(f => f.id === 2779047182)
const rings = base.loadGeometry()

test('90 Church: only the Vesey podium dispatches to the study', () => {
  assert.equal(typeof choose(base, rings, spec.bin), 'function')
  assert.equal(choose(base, rings, 1001236), undefined)
  const changed = base.loadGeometry()
  changed[0][1].x++
  assert.equal(choose(base, changed, spec.bin), undefined)
  const retained = parts.filter(f => f.id === 1573673782 || f.id === 1573673800)
  assert.equal(retained.flatMap(f => f.loadGeometry()).length, 3)
  for (const f of retained) {
    for (const ring of f.loadGeometry()) assert.equal(choose(f, [ring], spec.bin), undefined)
  }
})

const m = new Batch()
choose(base, rings, spec.bin)(m)
const { position, index, detail } = m.pack()
const [a, b] = spec.ring
const dx = b[0] - a[0], dz = b[1] - a[1], span = Math.hypot(dx, dz)
const local = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
  local.push(new Vector3((x * dx + z * dz) / span, position[i + 1] + 6.17, (z * dx - x * dz) / span))
}

function hit(x, y, z = 4, down = false) {
  const ray = new Ray(new Vector3(x, y, z), down ? new Vector3(0, -1, 0) : new Vector3(0, 0, -1))
  const p = new Vector3()
  let nearest
  for (let k = 0; k < index.length; k += 3) {
    const a = index[k], b = index[k + 1], c = index[k + 2]
    if (!ray.intersectTriangle(local[a], local[b], local[c], false, p)) continue
    const distance = p.distanceTo(ray.origin)
    if (!nearest || distance < nearest.distance) nearest = { distance, kind: detail[3 * a + 2], y: p.y, z: p.z }
  }
  return nearest
}

test('90 Church: measured deck and parapet, no duplicate setback mass', () => {
  assert.ok(index.length / 3 < 12000)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(local[index[i]], local[index[i + 1]], local[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9)
  }
  assert.ok(local.every(p => p.y < 47.27 && p.y > 4.16))
  for (const z of [-3, -30]) assert.ok(Math.abs(hit(58, 90, z, true).y - 46.29) < 0.001)
  assert.ok(Math.abs(hit(58, 90, 0.1, true).y - 47.26) < 0.001)
})

test('Vesey: paired glazed strips, projecting piers and the roundel ribbon', () => {
  for (const x of [11.2, 14.7, 57.3, 60.9, 103.4, 107]) {
    for (const y of [17.5, 24, 30.5, 36.5]) assert.ok(hit(x, y).kind > 9.125)
  }
  assert.ok(hit(54.3, 24).z > 0.05)
  assert.ok(hit(58.93, 24).z < 0)
  assert.ok(hit(13.83, 41.26).z > 0.34)
  assert.ok(hit(12.29, 41.26).z < -0.2)
})

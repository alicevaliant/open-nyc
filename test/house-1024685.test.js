import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { classifyRings } from '@mapbox/vector-tile'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import { TILE } from '../src/geo.js'
import spec from '../surveys/1024685.json' with { type: 'json' }

const [tx, ty] = spec.tile
const tile = decode(gunzipSync(readFileSync(new URL(`../public/harbor/14-${tx}-${ty}.gz`, import.meta.url))))
const part = [...features(tile.building)].find(f => f.id === spec.feature)
const study = studiesFor(spec.tile.join(','))
const matches = classifyRings(part.loadGeometry()).filter(r => study(part, r, spec.bin))
assert.equal(matches.length, 1)
const batch = new Batch()
study(part, matches[0], spec.bin)(batch)
const { position, index, detail } = batch.pack()
const [[x, z], [u, v]] = spec.ring
const angle = Math.atan2(v - z, u - x)
const points = []
for (let i = 0; i < position.length; i += 3) {
  const dx = position[i] - x * TILE / 4096, dz = position[i + 2] - z * TILE / 4096
  points.push(new Vector3(dx * Math.cos(angle) + dz * Math.sin(angle), position[i + 1] + 0.68,
    dz * Math.cos(angle) - dx * Math.sin(angle)))
}

test('1024685: exact tile dispatch and nondegenerate packed triangles', () => {
  assert.equal(study(part, matches[0], 0), undefined)
  const moved = structuredClone(matches[0])
  moved[0][1].x++
  assert.equal(study(part, moved, spec.bin), undefined)
  assert.ok(index.length / 3 <= 12000)
  for (let i = 0; i < index.length; i += 3) {
    assert.ok(new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]]).getArea() > 1e-9)
  }
})

function first(x, y, z, direction = [0, 0, -1]) {
  const ray = new Ray(new Vector3(x, y, z), new Vector3(...direction))
  const p = new Vector3()
  let best
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, p)) continue
    const distance = ray.origin.distanceTo(p)
    if (!best || distance < best.distance) best = { distance, y: p.y, z: p.z, x: p.x, kind: detail[3 * a + 2] }
  }
  return best
}
const top = (x, z) => first(x, 70, z, [0, -1, 0])?.y
function near(value, expected) {
  assert.ok(Math.abs(value - expected) < 0.007, `${value} vs ${expected}`)
}

test('West 42nd roof levels, projecting cornice and upper arches', () => {
  near(top(3.5, -5), 21.11)
  near(top(5.2, -16), 18.82)
  near(top(4, -24), 21.19)
  near(top(5, 1.3), 19.32)
  assert.equal(top(7, -31), undefined)
  for (const x of [1.5, 3.53, 5.63, 7.7, 10.638, 13.58, 15.68, 17.78, 19.84]) {
    near(first(x, 16.68, 4).z, -0.18)
    assert.equal(first(x, 16.68, 4).kind, 9.375)
    assert.ok(first(x + 0.43, 16.68, 4).z > 0)
  }
})

test('paired flights meet a raised landing over three ground doors', () => {
  for (const dir of [-1, 1]) {
    for (let j = 0; j < 18; j++) {
      const x = 10.638 + dir * (8.6 - (j + 0.5) * 4.36 / 18)
      const hit = first(x, 3.38, 2.13, [0, -1, 0])
      near(hit.y, (j + 1) * 3.37 / 18)
    }
  }
  near(first(10.68, 4, 2, [0, -1, 0]).y, 3.37)
  near(first(10.68, 3.67, 5).z, 3.65)
  for (const x of [8.58, 10.7, 12.82]) {
    near(first(x, 1.61, 5).z, 2.88)
    assert.equal(first(x, 1.61, 5).kind, 9.375)
  }
})
